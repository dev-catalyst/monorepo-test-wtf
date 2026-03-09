import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import type Redis from 'ioredis';

import { REDIS_CLIENT_TOKEN } from '@wtfstudios/common';

import {
  BetLimitsCacheKey,
  EffectiveBetLimits,
  IBetLimitsCacheService,
} from '../../application/services/bet-limits-cache.service.interface';

@Injectable({ scope: Scope.REQUEST })
export class BetLimitsCacheService implements IBetLimitsCacheService {
  private readonly logger = new Logger(BetLimitsCacheService.name);

  protected readonly CACHE_PREFIX = 'bet_limits:';
  protected readonly CACHE_TTL = 300; // 5 min

  constructor(
    @Inject(REDIS_CLIENT_TOKEN)
    protected readonly _redisClient: Redis,
  ) {}

  protected buildKey(key: BetLimitsCacheKey): string {
    return `${this.CACHE_PREFIX}${key.merchantId}:${key.gameId}:${key.currency}`;
  }

  async getEffectiveBetLimits(
    key: BetLimitsCacheKey,
  ): Promise<EffectiveBetLimits | null> {
    try {
      const redisKey = this.buildKey(key);
      const cached = await this._redisClient.get(redisKey);

      if (!cached) return null;

      try {
        return JSON.parse(cached) as EffectiveBetLimits;
      } catch (err) {
        this.logger.warn(
          `Failed to parse bet limits cache for ${redisKey}`,
          err,
        );
        await this._redisClient.del(redisKey);
        return null;
      }
    } catch (error) {
      this.logger.error('Redis error reading bet limits cache', error);
      return null; // fail open
    }
  }

  async setEffectiveBetLimits(
    key: BetLimitsCacheKey,
    limits: EffectiveBetLimits,
  ): Promise<void> {
    const redisKey = this.buildKey(key);

    await this._redisClient.setex(
      redisKey,
      this.CACHE_TTL,
      JSON.stringify(limits),
    );
  }

  async invalidateEffectiveBetLimits(key: BetLimitsCacheKey): Promise<void> {
    await this._redisClient.del(this.buildKey(key));
  }
}
