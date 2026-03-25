import {
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
  NestInterceptor,
  Optional,
} from '@nestjs/common';
import { ModuleRef, Reflector } from '@nestjs/core';

import { Request } from 'express';
import { Observable, catchError, tap } from 'rxjs';

import {
  ActorType,
  type AuditLogEntry,
  AuditStatus,
  type Event,
  type IEventDispatcher,
} from '@wtfstudios/common';

import { DIToken, ServiceToken } from '../../../common/di-tokens';
import type { IAuditService } from '../../application/services/audit.service.interface';
import {
  AUDIT_METADATA_KEY,
  type AuditConfig,
} from '../decorators/audit.decorator';

export const AUDIT_EVENT_CLASS = 'AUDIT_EVENT_CLASS';
export const AUDIT_SERVICE_NAME = 'AUDIT_SERVICE_NAME';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly _logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly _reflector: Reflector,
    private readonly _moduleRef: ModuleRef,
    @Inject(ServiceToken.AUDIT_SERVICE)
    private readonly _auditService: IAuditService,
    @Inject(AUDIT_SERVICE_NAME)
    private readonly _serviceName: string,
    @Optional()
    @Inject(AUDIT_EVENT_CLASS)
    private readonly _eventClass?: new (
      eventId: string,
      payload: AuditLogEntry,
    ) => Event<string, AuditLogEntry>,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const auditConfig = this._reflector.get<AuditConfig | undefined>(
      AUDIT_METADATA_KEY,
      context.getHandler(),
    );

    if (!auditConfig || context.getType() !== 'http') {
      return next.handle();
    }

    if (!this._auditService.isEnabled) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<Request>();
    const startTime = Date.now();

    return next.handle().pipe(
      tap((response) => {
        void this.logAudit(auditConfig, request, startTime, response);
      }),
      catchError((error: Error & { status?: number; code?: string }) => {
        void this.logAudit(auditConfig, request, startTime, undefined, error);
        throw error;
      }),
    );
  }

  private async logAudit(
    config: AuditConfig,
    request: Request,
    startTime: number,
    response?: unknown,
    error?: Error & { status?: number; code?: string },
  ): Promise<void> {
    try {
      const eventDispatcher = await this._moduleRef.resolve<IEventDispatcher>(
        DIToken.EVENT_DISPATCHER,
      );

      if (!eventDispatcher || !this._eventClass) {
        this._logger.warn(
          'Audit event dispatcher not configured — audit entry not dispatched',
        );
        return;
      }

      const merchant = (request as unknown as Record<string, unknown>)[
        'merchant'
      ] as { id?: string } | undefined;
      const apiKeyIdentity = (request as unknown as Record<string, unknown>)[
        'apiKey'
      ] as { id?: string; name?: string } | undefined;
      const durationMs = Date.now() - startTime;

      const actorType =
        config.actorType ?? this.resolveActorType(merchant, apiKeyIdentity);
      const actorId = config.extractActorId
        ? config.extractActorId(request)
        : (apiKeyIdentity?.id ?? merchant?.id ?? 'system');

      const resourceId = config.extractResourceId
        ? config.extractResourceId(request, response)
        : (request.params['id'] ?? request.params['sessionId'] ?? 'unknown');

      const entry: AuditLogEntry = {
        service: this._serviceName,
        action: config.action,
        actorType,
        actorId,
        resourceType: config.resourceType,
        resourceId,
        merchantId: merchant?.id,
        ipAddress: request.ip,
        durationMs,
        status: error ? AuditStatus.FAILURE : AuditStatus.SUCCESS,
        ...(config.captureAfterState && response
          ? { afterState: response as Record<string, unknown> }
          : {}),
        ...(error
          ? {
              errorCode: String(error.status ?? error.code ?? 'UNKNOWN'),
              errorMessage: error.message,
            }
          : {}),
      };

      this._auditService.logAsync(entry, eventDispatcher, this._eventClass);
    } catch (e) {
      this._logger.error('Failed to log audit entry', e);
    }
  }

  private resolveActorType(
    merchant: { id?: string } | undefined,
    apiKeyIdentity: { id?: string } | undefined,
  ): ActorType {
    if (apiKeyIdentity) return ActorType.ADMIN;
    return merchant ? ActorType.MERCHANT : ActorType.SYSTEM;
  }
}
