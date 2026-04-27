import {
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';

import * as Sentry from '@sentry/node';
import { InjectMetric } from '@willsoto/nestjs-prometheus';
import { Counter } from 'prom-client';
import { Observable } from 'rxjs';

import {
  ApiErrorCode,
  AuthBlockedException,
  AuthFailureTrackerService,
  BusinessLogicException,
  SecurityService,
} from '@wtfstudios/common';

import { SessionCacheService } from '../../../application/services/session-cache.service';
import { MetricToken, ServiceToken } from '../../di-tokens';
import {
  type ISessionContext,
  type SessionParams,
} from '../services/session-context.service';

@Injectable()
export class SessionHashInterceptor implements NestInterceptor {
  constructor(
    private readonly _securityService: SecurityService,
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
    @Inject(ServiceToken.AUTH_FAILURE_TRACKER)
    private readonly _authTracker: AuthFailureTrackerService,
    private readonly _sessionCache: SessionCacheService,
    @InjectMetric(MetricToken.SESSION_CACHE_HITS)
    private readonly _cacheHitCounter: Counter,
    @InjectMetric(MetricToken.SESSION_CACHE_MISSES)
    private readonly _cacheMissCounter: Counter,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest();
    const ip: string = request.ip ?? 'unknown';
    const identifier = `session:${ip}`;

    const hash = request.body?.hash || request.query?.hash;

    if (!hash) {
      throw new BusinessLogicException(
        ApiErrorCode.GAME_SESSION_INVALID,
        'Session hash is required',
        'No session hash provided in request',
      );
    }

    const blockRecord = await this._authTracker.isBlocked(identifier);
    if (blockRecord) {
      Sentry.captureException({
        message: 'Blocked session auth attempt',
        ip,
        blockedUntil: blockRecord.blockedUntil,
      });
      const retryAfterSeconds = Math.max(
        0,
        Math.ceil(
          (new Date(blockRecord.blockedUntil).getTime() - Date.now()) / 1000,
        ),
      );
      const response = context.switchToHttp().getResponse();
      response.setHeader('Retry-After', retryAfterSeconds);
      throw new AuthBlockedException(
        blockRecord.blockedUntil,
        blockRecord.reason,
      );
    }

    // Cache-first: try cached session before decrypting
    const cached = await this._sessionCache.get(hash);

    if (cached) {
      this.validateRequiredFields(cached);
      this._sessionContext.setSessionParams(cached);
      this._cacheHitCounter.inc();
      await this._sessionCache.touch(hash, cached.session_id);
      await this._authTracker.clearFailures(identifier);
      return next.handle();
    }

    // Cache miss: decrypt and validate
    this._cacheMissCounter.inc();

    let sessionParams: SessionParams;

    try {
      sessionParams = JSON.parse(this._securityService.decrypt(hash));
    } catch {
      await this._authTracker.recordFailure(identifier, {
        ip,
        endpoint: request.url as string,
        errorCode: ApiErrorCode.GAME_SESSION_INVALID,
      });

      Sentry.captureException({
        message: 'Invalid or tampered session hash',
        ip,
        endpoint: request.url as string,
      });

      throw new BusinessLogicException(
        ApiErrorCode.GAME_SESSION_INVALID,
        'Invalid or tampered session hash',
        'The session hash provided is invalid or has been altered.',
      );
    }

    this.validateRequiredFields(sessionParams);

    // Cache for future requests (SessionCacheService handles errors internally)
    await this._sessionCache.set(hash, sessionParams);

    this._sessionContext.setSessionParams(sessionParams);
    await this._authTracker.clearFailures(identifier);

    return next.handle();
  }

  private validateRequiredFields(sessionParams: SessionParams): void {
    const requiredFields: (keyof SessionParams)[] = [
      'currency',
      'session_id',
      'game_id',
      'player_id',
      'merchant_id',
    ];

    for (const field of requiredFields) {
      if (!sessionParams[field]) {
        throw new BusinessLogicException(
          ApiErrorCode.GAME_SESSION_INVALID,
          'Invalid session data',
          `Missing required field: ${field}`,
        );
      }
    }
  }
}
