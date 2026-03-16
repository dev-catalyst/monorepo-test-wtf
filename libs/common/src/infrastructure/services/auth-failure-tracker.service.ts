import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { Redis } from 'ioredis';

import { REDIS_CLIENT_TOKEN } from '../redis';

export interface FailureMetadata {
  ip?: string;
  endpoint?: string;
  errorCode?: string;
  [key: string]: string | undefined;
}

export interface FailureRecord {
  timestamp: number;
  metadata: FailureMetadata;
}

export interface BlockRecord {
  reason: string;
  blockedAt: string;
  blockedUntil: string;
}

@Injectable()
export class AuthFailureTrackerService {
  static readonly FAILURES_KEY_PREFIX = 'auth:failures';
  static readonly BLOCKED_KEY_PREFIX = 'auth:blocked';

  private readonly _logger = new Logger(AuthFailureTrackerService.name);

  constructor(
    @Inject(REDIS_CLIENT_TOKEN) private readonly _redis: Redis,
    private readonly _configService: ConfigService,
  ) {}

  private get _maxFailures(): number {
    return this._configService.get<number>('AUTH_MAX_FAILURES', 5);
  }

  private get _blockDurationSeconds(): number {
    return this._configService.get<number>('AUTH_BLOCK_DURATION_SECONDS', 900);
  }

  private get _trackingWindowSeconds(): number {
    return this._configService.get<number>('AUTH_TRACKING_WINDOW_SECONDS', 300);
  }

  /**
   * Records an authentication failure for the given identifier.
   * Uses a sliding-window sorted set. Auto-blocks when the failure threshold
   * is reached within the tracking window.
   */
  async recordFailure(
    identifier: string,
    metadata: FailureMetadata = {},
  ): Promise<void> {
    const nowMs = Date.now();
    const windowMs = this._trackingWindowSeconds * 1000;
    const failuresKey = `${AuthFailureTrackerService.FAILURES_KEY_PREFIX}:${identifier}`;

    const tx = this._redis.multi();
    tx.zremrangebyscore(failuresKey, '-inf', nowMs - windowMs);
    tx.zadd(failuresKey, nowMs, JSON.stringify({ timestamp: nowMs, metadata }));
    tx.zcard(failuresKey);
    tx.pexpire(failuresKey, windowMs * 2);

    const results = await tx.exec();
    const count = Number(results?.[2]?.[1] ?? 1);

    this._logger.warn(
      `Auth failure recorded [${identifier}]: ${count}/${this._maxFailures} in window`,
    );

    if (count >= this._maxFailures) {
      await this.blockIdentifier(
        identifier,
        `Auto-blocked after ${count} failed attempts`,
      );
    }
  }

  /**
   * Returns the active block record for an identifier, or null if not blocked.
   */
  async isBlocked(identifier: string): Promise<BlockRecord | null> {
    const blockedKey = `${AuthFailureTrackerService.BLOCKED_KEY_PREFIX}:${identifier}`;
    const data = await this._redis.get(blockedKey);
    if (!data) return null;

    try {
      return JSON.parse(data) as BlockRecord;
    } catch {
      return null;
    }
  }

  /**
   * Manually blocks an identifier with a configurable TTL.
   */
  async blockIdentifier(identifier: string, reason: string): Promise<void> {
    const blockedKey = `${AuthFailureTrackerService.BLOCKED_KEY_PREFIX}:${identifier}`;
    const blockedUntil = new Date(
      Date.now() + this._blockDurationSeconds * 1000,
    ).toISOString();
    const record: BlockRecord = {
      reason,
      blockedAt: new Date().toISOString(),
      blockedUntil,
    };

    await this._redis.set(
      blockedKey,
      JSON.stringify(record),
      'EX',
      this._blockDurationSeconds,
    );

    this._logger.warn(
      `Identifier blocked [${identifier}] until ${blockedUntil}: ${reason}`,
    );
  }

  /**
   * Clears failure history for an identifier on successful authentication.
   */
  async clearFailures(identifier: string): Promise<void> {
    const failuresKey = `${AuthFailureTrackerService.FAILURES_KEY_PREFIX}:${identifier}`;
    await this._redis.del(failuresKey);
  }

  /**
   * Manually unblocks an identifier (admin action).
   */
  async unblock(identifier: string): Promise<void> {
    const blockedKey = `${AuthFailureTrackerService.BLOCKED_KEY_PREFIX}:${identifier}`;
    await this._redis.del(blockedKey);
    this._logger.log(`Identifier unblocked: [${identifier}]`);
  }

  /**
   * Returns all failure records for an identifier within the sorted set.
   */
  async getFailureHistory(identifier: string): Promise<FailureRecord[]> {
    const failuresKey = `${AuthFailureTrackerService.FAILURES_KEY_PREFIX}:${identifier}`;
    const members = await this._redis.zrange(failuresKey, 0, -1);

    return members.map((m) => {
      try {
        return JSON.parse(m) as FailureRecord;
      } catch {
        return { timestamp: 0, metadata: {} };
      }
    });
  }

  /**
   * Scans Redis for all currently blocked identifiers.
   * Uses SCAN (never KEYS) to avoid blocking the Redis event loop.
   */
  async getBlockedIdentifiers(): Promise<
    Array<{ identifier: string; record: BlockRecord }>
  > {
    const pattern = `${AuthFailureTrackerService.BLOCKED_KEY_PREFIX}:*`;
    const results: Array<{ identifier: string; record: BlockRecord }> = [];

    let cursor = '0';
    do {
      const [nextCursor, keys] = await this._redis.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100,
      );
      cursor = nextCursor;

      if (keys.length > 0) {
        const values = await this._redis.mget(...keys);
        for (let i = 0; i < keys.length; i++) {
          const data = values[i];
          if (data) {
            try {
              const identifier = keys[i].slice(
                `${AuthFailureTrackerService.BLOCKED_KEY_PREFIX}:`.length,
              );
              results.push({
                identifier,
                record: JSON.parse(data) as BlockRecord,
              });
            } catch {
              // skip malformed records
            }
          }
        }
      }
    } while (cursor !== '0');

    return results;
  }
}
