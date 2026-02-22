import { Inject, Injectable, Logger } from '@nestjs/common';

import type Redis from 'ioredis';

import type {
  IShutdownStateService,
  ShutdownCheckResult,
  ShutdownState,
} from '../../application';
import { ShutdownLevel } from '../../domain';
import { REDIS_CLIENT_TOKEN } from '../redis';

@Injectable()
export class ShutdownStateService implements IShutdownStateService {
  private readonly logger = new Logger(ShutdownStateService.name);
  protected readonly CACHE_PREFIX = 'shutdown:';
  protected readonly CACHE_TTL = 86400; // 24 hours in seconds

  constructor(
    @Inject(REDIS_CLIENT_TOKEN)
    protected readonly _redisClient: Redis,
  ) {}

  protected buildKey(
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
  ): string {
    switch (level) {
      case ShutdownLevel.SYSTEM:
        return `${this.CACHE_PREFIX}system`;
      case ShutdownLevel.GAME:
        if (!gameId) {
          throw new Error(
            'ShutdownStateService.buildKey: gameId is required when level is GAME',
          );
        }
        return `${this.CACHE_PREFIX}game:${gameId}`;
      case ShutdownLevel.MERCHANT:
        if (!merchantId) {
          throw new Error(
            'ShutdownStateService.buildKey: merchantId is required when level is MERCHANT',
          );
        }
        return `${this.CACHE_PREFIX}merchant:${merchantId}`;
      case ShutdownLevel.GAME_MERCHANT:
        if (!gameId || !merchantId) {
          throw new Error(
            'ShutdownStateService.buildKey: gameId and merchantId are required when level is GAME_MERCHANT',
          );
        }
        return `${this.CACHE_PREFIX}game:${gameId}:merchant:${merchantId}`;
      default:
        throw new Error(
          `ShutdownStateService.buildKey: unsupported shutdown level: ${level}`,
        );
    }
  }

  async setShutdown(state: ShutdownState): Promise<void> {
    if (!state.isActive) {
      await this.clearShutdown(state.level, state.gameId, state.merchantId);
      return;
    }

    const key = this.buildKey(state.level, state.gameId, state.merchantId);
    await this._redisClient.setex(
      key,
      this.CACHE_TTL,
      JSON.stringify({
        isActive: state.isActive,
        reason: state.reason,
      }),
    );
  }

  async clearShutdown(
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
  ): Promise<void> {
    const key = this.buildKey(level, gameId, merchantId);
    await this._redisClient.del(key);
  }

  async isSystemShutdown(): Promise<ShutdownCheckResult> {
    try {
      const key = this.buildKey(ShutdownLevel.SYSTEM);
      const cached = await this._redisClient.get(key);

      if (cached) {
        try {
          const data = JSON.parse(cached);
          if (data?.isActive) {
            return {
              isShutdown: true,
              level: ShutdownLevel.SYSTEM,
              reason: data.reason,
            };
          }
        } catch (error) {
          this.logger.warn(
            `Failed to parse cached shutdown data for key ${key}`,
            error,
          );
          await this._redisClient.del(key);
        }
      }
    } catch (error) {
      this.logger.error(
        'Redis error during system shutdown check, failing open',
        error,
      );
    }

    return { isShutdown: false };
  }

  async isShutdown(
    gameId?: string,
    merchantId?: string,
  ): Promise<ShutdownCheckResult> {
    const checks: { key: string; level: ShutdownLevel }[] = [
      {
        key: this.buildKey(ShutdownLevel.SYSTEM),
        level: ShutdownLevel.SYSTEM,
      },
    ];

    if (gameId) {
      checks.push({
        key: this.buildKey(ShutdownLevel.GAME, gameId),
        level: ShutdownLevel.GAME,
      });
    }

    if (merchantId) {
      checks.push({
        key: this.buildKey(ShutdownLevel.MERCHANT, undefined, merchantId),
        level: ShutdownLevel.MERCHANT,
      });
    }

    if (gameId && merchantId) {
      checks.push({
        key: this.buildKey(ShutdownLevel.GAME_MERCHANT, gameId, merchantId),
        level: ShutdownLevel.GAME_MERCHANT,
      });
    }

    try {
      const keys = checks.map((c) => c.key);
      const results = await this._redisClient.mget(...keys);

      for (let i = 0; i < checks.length; i++) {
        const cached = results[i];
        if (cached) {
          let data: any;
          try {
            data = JSON.parse(cached);
          } catch (error) {
            this.logger.warn(
              `Failed to parse cached shutdown data for key ${checks[i].key}`,
              error,
            );
            await this._redisClient.del(checks[i].key);
            continue;
          }

          if (data?.isActive) {
            return {
              isShutdown: true,
              level: checks[i].level,
              reason: data.reason,
            };
          }
        }
      }
    } catch (error) {
      this.logger.error(
        'Redis error during shutdown check, failing open',
        error,
      );
    }

    return { isShutdown: false };
  }
}
