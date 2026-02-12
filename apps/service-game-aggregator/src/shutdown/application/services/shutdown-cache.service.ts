import { Inject, Injectable, Logger } from '@nestjs/common';

import type Redis from 'ioredis';

import { type IDbContext } from '../../../common/application/db-context.interface';
import { DIToken } from '../../../common/di-tokens';
import { ShutdownCheckResult } from '../../domain/dtos/shutdown-check-result.dto';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

@Injectable()
export class ShutdownCacheService {
  private readonly logger = new Logger(ShutdownCacheService.name);
  private readonly CACHE_PREFIX = 'shutdown:';
  private readonly CACHE_TTL = 300; // 5 minutes in seconds

  constructor(
    @Inject(DIToken.REDIS_CLIENT)
    private readonly redis: Redis,
    // @Inject(DbContextToken.SHUTDOWN_REPOSITORY)
    // private readonly shutdownRepository: IShutdownRepository,
    @Inject(DIToken.DB_CONTEXT)
    private readonly _dbContext: IDbContext,
  ) {}

  // Build cache key based on level
  private buildKey(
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
            'ShutdownCacheService.buildKey: gameId is required when level is GAME',
          );
        }
        return `${this.CACHE_PREFIX}game:${gameId}`;
      case ShutdownLevel.MERCHANT:
        if (!merchantId) {
          throw new Error(
            'ShutdownCacheService.buildKey: merchantId is required when level is MERCHANT',
          );
        }
        return `${this.CACHE_PREFIX}merchant:${merchantId}`;
      case ShutdownLevel.GAME_MERCHANT:
        if (!gameId || !merchantId) {
          throw new Error(
            'ShutdownCacheService.buildKey: gameId and merchantId are required when level is GAME_MERCHANT',
          );
        }
        return `${this.CACHE_PREFIX}game:${gameId}:merchant:${merchantId}`;
      default:
        throw new Error(
          `ShutdownCacheService.buildKey: unsupported shutdown level: ${level}`,
        );
    }
  }

  // Set shutdown state in cache
  // If the shutdown is inactive, it removes the cache entry instead of storing it
  async setShutdown(state: ShutdownState): Promise<void> {
    if (!state.isActive) {
      // Don't cache inactive shutdowns - remove them from cache instead
      await this.clearShutdown(state.level, state.gameId, state.merchantId);
      return;
    }

    const key = this.buildKey(state.level, state.gameId, state.merchantId);
    await this.redis.setex(
      key,
      this.CACHE_TTL,
      JSON.stringify({
        isActive: state.isActive,
        reason: state.reason,
        initiatedAt: state.initiatedAt,
      }),
    );
  }

  // Remove shutdown from cache
  async clearShutdown(
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
  ): Promise<void> {
    const key = this.buildKey(level, gameId, merchantId);
    await this.redis.del(key);
  }

  // Check if shutdown is active (checks all applicable levels based on available context)
  async isShutdown(
    gameId?: string,
    merchantId?: string,
  ): Promise<ShutdownCheckResult> {
    // Build checks based on available context; SYSTEM is always checked
    const checks: { key: string; level: ShutdownLevel }[] = [
      { key: this.buildKey(ShutdownLevel.SYSTEM), level: ShutdownLevel.SYSTEM },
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

    for (const check of checks) {
      const cached = await this.redis.get(check.key);
      if (cached) {
        let data: any;
        try {
          data = JSON.parse(cached);
        } catch (error) {
          // Corrupted or invalid JSON in cache; remove entry and treat as cache miss
          this.logger.warn(
            `Failed to parse cached shutdown data for key ${check.key}`,
            error,
          );
          await this.redis.del(check.key);
          continue;
        }

        if (data?.isActive) {
          return {
            isShutdown: true,
            level: check.level,
            reason: data.reason,
          };
        }
      }
    }

    return { isShutdown: false };
  }

  // Sync cache from database (for startup or recovery)
  async syncFromDatabase(): Promise<void> {
    const activeShutdowns =
      await this._dbContext.shutdownRepository.findAllActive();
    for (const shutdown of activeShutdowns) {
      await this.setShutdown(shutdown);
    }
  }
}
