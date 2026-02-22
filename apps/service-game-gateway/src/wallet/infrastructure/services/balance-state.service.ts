import { Inject, Injectable, Logger } from '@nestjs/common';

import type Redis from 'ioredis';

import { REDIS_CLIENT_TOKEN } from '@wtfstudios/common';

import { IBalanceStateService } from '../../application/services/balance-state-service.interface';

@Injectable()
export class BalanceStateService implements IBalanceStateService {
  private readonly _logger = new Logger(BalanceStateService.name);
  protected readonly CACHE_PREFIX = 'balance:';
  protected readonly CACHE_TTL = 60; // 60 seconds

  constructor(
    @Inject(REDIS_CLIENT_TOKEN)
    protected readonly _redisClient: Redis,
  ) {}

  async getBalance(
    playerId: string,
    merchantId: string,
    currency: string,
  ): Promise<number | null> {
    if (!this._redisClient) {
      return null;
    }

    try {
      const key = this._buildKey(playerId, merchantId, currency);
      const cached = await this._redisClient.get(key);

      if (cached === null) {
        return null;
      }

      const balance = Number.parseFloat(cached);

      if (Number.isNaN(balance)) {
        this._logger.warn(
          `Invalid cached balance value for key ${key}: ${cached}`,
        );
        return null;
      }

      this._logger.debug(`Cache hit for ${key}: ${balance}`);
      return balance;
    } catch (error) {
      this._logger.warn(
        `Redis get failed (graceful degradation): ${(error as Error).message}`,
      );
      return null;
    }
  }

  async setBalance(
    playerId: string,
    merchantId: string,
    currency: string,
    balance: number,
  ): Promise<void> {
    if (!this._redisClient) {
      return;
    }

    try {
      const key = this._buildKey(playerId, merchantId, currency);
      await this._redisClient.setex(key, this.CACHE_TTL, balance.toString());
      this._logger.debug(
        `Cache set for ${key}: ${balance} (TTL: ${this.CACHE_TTL}s)`,
      );
    } catch (error) {
      this._logger.warn(
        `Redis set failed (graceful degradation): ${(error as Error).message}`,
      );
    }
  }

  async invalidate(
    playerId: string,
    merchantId: string,
    currency: string,
  ): Promise<void> {
    if (!this._redisClient) {
      return;
    }

    try {
      const key = this._buildKey(playerId, merchantId, currency);
      await this._redisClient.del(key);
      this._logger.debug(`Cache invalidated for ${key}`);
    } catch (error) {
      this._logger.warn(
        `Redis del failed (graceful degradation): ${(error as Error).message}`,
      );
    }
  }

  private _buildKey(
    playerId: string,
    merchantId: string,
    currency: string,
  ): string {
    return `${this.CACHE_PREFIX}${merchantId}:${playerId}:${currency}`;
  }
}
