import { Inject, Injectable, Logger } from '@nestjs/common';

import type Redis from 'ioredis';

import { REDIS_CLIENT_TOKEN } from '@wtfstudios/common';

import { type IDemoBalanceService } from '../../application/services/demo-balance-service.interface';

@Injectable()
export class DemoBalanceService implements IDemoBalanceService {
  private readonly _logger = new Logger(DemoBalanceService.name);
  private readonly CACHE_PREFIX = 'demo-balance:';
  private readonly CACHE_TTL = 1800; // 30 min (matches SESSION_TIMEOUT_MS)

  constructor(
    @Inject(REDIS_CLIENT_TOKEN)
    private readonly _redis: Redis,
  ) {}

  async getBalance(sessionId: string): Promise<number | null> {
    try {
      const cached = await this._redis.get(this.CACHE_PREFIX + sessionId);
      if (cached === null) {
        return null;
      }
      const parsed = Number.parseFloat(cached);
      if (!Number.isFinite(parsed)) {
        this._logger.warn(
          `Invalid cached demo balance value for session ${sessionId}: "${cached}"`,
        );
        return null;
      }
      return parsed;
    } catch {
      this._logger.warn(
        `Redis get failed for demo balance (session: ${sessionId})`,
      );
      return null;
    }
  }

  async setBalance(sessionId: string, balance: number): Promise<void> {
    try {
      await this._redis.set(
        this.CACHE_PREFIX + sessionId,
        balance.toString(),
        'EX',
        this.CACHE_TTL,
      );
    } catch {
      this._logger.warn(
        `Redis set failed for demo balance (session: ${sessionId})`,
      );
    }
  }

  async adjustBalance(sessionId: string, delta: number): Promise<number> {
    const key = this.CACHE_PREFIX + sessionId;
    const result = await this._redis.incrbyfloat(key, delta);
    await this._redis.expire(key, this.CACHE_TTL);
    return Number(result);
  }
}
