import { Inject, Injectable, Logger, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClsServiceManager } from 'nestjs-cls';

import { randomUUID } from 'node:crypto';

import type {
  AuditLogEntry,
  Event,
  IEventDispatcher,
} from '@wtfstudios/common';
import { SecurityService } from '@wtfstudios/common';

import type { IDbContext } from '../../../common/application/db-context.interface';
import { AuditLog } from '../../domain/entities/audit-log.entity';
import type { IAuditService } from './audit.service.interface';

const SENSITIVE_FIELDS = ['secret_key', 'password', 'token', 'webhook_url'];

@Injectable({ scope: Scope.REQUEST })
export class AuditService implements IAuditService {
  private readonly _logger = new Logger(AuditService.name);

  constructor(
    @Inject(SecurityService)
    private readonly _securityService: SecurityService,
    private readonly _configService: ConfigService,
  ) {}

  get isEnabled(): boolean {
    return this._configService.get<string>('AUDIT_ENABLED', 'true') !== 'false';
  }

  get isAsync(): boolean {
    return this._configService.get<string>('AUDIT_ASYNC', 'true') !== 'false';
  }

  async log(dbContext: IDbContext, entry: AuditLogEntry): Promise<void> {
    if (!this.isEnabled) return;

    const sanitized = this.sanitizeEntry(entry);
    const requestId = this.getRequestId();

    try {
      await dbContext.auditLogRepository.create(
        new AuditLog({
          ...sanitized,
          requestId: sanitized.requestId ?? requestId,
        }),
      );
    } catch (error) {
      this._logger.error('Failed to persist audit log entry', error);
    }
  }

  logAsync(
    entry: AuditLogEntry,
    eventDispatcher: IEventDispatcher,
    EventClass: new (
      eventId: string,
      payload: AuditLogEntry,
    ) => Event<string, AuditLogEntry>,
  ): void {
    if (!this.isEnabled) return;

    const sanitized = this.sanitizeEntry(entry);
    const requestId = this.getRequestId();

    const event = new EventClass(requestId ?? randomUUID(), {
      ...sanitized,
      requestId: sanitized.requestId ?? requestId,
    });

    eventDispatcher.register(event);
    eventDispatcher.dispatchEvents();
  }

  private sanitizeEntry(entry: AuditLogEntry): AuditLogEntry {
    return {
      ...entry,
      beforeState: entry.beforeState
        ? this.sanitizeState(entry.beforeState)
        : undefined,
      afterState: entry.afterState
        ? this.sanitizeState(entry.afterState)
        : undefined,
    };
  }

  private sanitizeState(
    state: Record<string, unknown>,
  ): Record<string, unknown> {
    const sanitized = { ...state };
    for (const field of SENSITIVE_FIELDS) {
      if (field in sanitized && typeof sanitized[field] === 'string') {
        sanitized[field] = this._securityService.encrypt(sanitized[field]);
      }
    }
    return sanitized;
  }

  private getRequestId(): string | undefined {
    try {
      const cls = ClsServiceManager.getClsService();
      return cls?.getId();
    } catch {
      return undefined;
    }
  }
}
