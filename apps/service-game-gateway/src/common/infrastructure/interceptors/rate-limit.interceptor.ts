import {
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';

import { Request, Response } from 'express';
import { Observable } from 'rxjs';

import {
  RateLimiterService,
  TooManyRequestsException,
} from '@wtfstudios/common';

import { ServiceToken } from '../../di-tokens';
import {
  RATE_LIMIT_METADATA_KEY,
  type RateLimitMetadata,
} from '../decorators/rate-limit.decorator';
import type { ISessionContext } from '../services/session-context.service';

@Injectable()
export class RateLimitInterceptor implements NestInterceptor {
  constructor(
    private readonly _reflector: Reflector,
    private readonly _configService: ConfigService,
    @Inject(ServiceToken.RATE_LIMITER_SERVICE)
    private readonly _rateLimiterService: RateLimiterService,
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const enabled = this._configService.get<string>(
      'RATE_LIMIT_ENABLED',
      'true',
    );
    if (enabled === 'false') {
      return next.handle();
    }

    const metadata = this._reflector.get<RateLimitMetadata | undefined>(
      RATE_LIMIT_METADATA_KEY,
      context.getHandler(),
    );

    if (!metadata) {
      return next.handle();
    }

    const windowSec =
      metadata.windowSec ??
      this._configService.get<number>('RATE_LIMIT_WINDOW_SEC', 60);
    const response = context.switchToHttp().getResponse<Response>();

    if (metadata.useIp) {
      return this._checkIpRateLimit(
        context,
        next,
        metadata,
        windowSec,
        response,
      );
    }

    return this._checkSessionRateLimit(
      context,
      next,
      metadata,
      windowSec,
      response,
    );
  }

  private async _checkIpRateLimit(
    context: ExecutionContext,
    next: CallHandler,
    metadata: RateLimitMetadata,
    windowSec: number,
    response: Response,
  ): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest<Request>();
    const ip = request.ip ?? request.socket?.remoteAddress ?? 'unknown';
    const ipLimit =
      metadata.ipLimit ??
      this._configService.get<number>('RATE_LIMIT_IP_LIMIT', 30);

    const result = await this._rateLimiterService.checkRateLimit({
      key: `ip:${ip}`,
      limit: ipLimit,
      windowSec,
    });

    response.setHeader('X-RateLimit-Limit', ipLimit);
    response.setHeader('X-RateLimit-Remaining', result.remaining);
    response.setHeader('X-RateLimit-Reset', result.resetAt);

    if (!result.allowed) {
      response.setHeader('Retry-After', result.retryAfterSeconds);
      throw new TooManyRequestsException();
    }

    return next.handle();
  }

  private async _checkSessionRateLimit(
    context: ExecutionContext,
    next: CallHandler,
    metadata: RateLimitMetadata,
    windowSec: number,
    response: Response,
  ): Promise<Observable<unknown>> {
    const playerLimit =
      metadata.playerLimit ??
      this._configService.get<number>('RATE_LIMIT_PLAYER_LIMIT', 60);
    const merchantLimit =
      metadata.merchantLimit ??
      this._configService.get<number>('RATE_LIMIT_MERCHANT_LIMIT', 600);
    const merchantGlobalLimit =
      metadata.merchantGlobalLimit ??
      this._configService.get<number>('RATE_LIMIT_MERCHANT_GLOBAL_LIMIT', 1000);
    const { merchantId, playerId, sessionId } = this._sessionContext;
    const handlerName = context.getHandler().name;

    const [merchantGlobalResult, merchantResult, playerResult] =
      await Promise.all([
        this._rateLimiterService.checkRateLimit({
          key: `merchant:${merchantId}:global`,
          limit: merchantGlobalLimit,
          windowSec,
        }),
        this._rateLimiterService.checkRateLimit({
          key: `merchant:${merchantId}:${handlerName}`,
          limit: merchantLimit,
          windowSec,
        }),
        this._rateLimiterService.checkRateLimit({
          key: `player:${merchantId}:${playerId}:${sessionId}:${handlerName}`,
          limit: playerLimit,
          windowSec,
        }),
      ]);

    const deniedResults = [
      merchantGlobalResult,
      merchantResult,
      playerResult,
    ].filter((r) => !r.allowed);

    const denied = deniedResults.length > 0;

    // When denied, surface the result that blocks longest so Retry-After is accurate
    const deniedResult = deniedResults.reduce<
      typeof merchantResult | undefined
    >(
      (worst, r) =>
        !worst || r.retryAfterSeconds > worst.retryAfterSeconds ? r : worst,
      undefined,
    );

    const activeResult = denied ? deniedResult! : playerResult;
    const activeLimit =
      activeResult === merchantGlobalResult
        ? merchantGlobalLimit
        : activeResult === merchantResult
          ? merchantLimit
          : playerLimit;

    response.setHeader('X-RateLimit-Limit', activeLimit);
    response.setHeader('X-RateLimit-Remaining', activeResult.remaining);
    response.setHeader('X-RateLimit-Reset', activeResult.resetAt);

    if (denied) {
      response.setHeader('Retry-After', activeResult.retryAfterSeconds);
      throw new TooManyRequestsException();
    }

    return next.handle();
  }
}
