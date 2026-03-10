import { Inject, Injectable, Logger } from '@nestjs/common';

import { Redis } from 'ioredis';
import { randomUUID } from 'node:crypto';

import { REDIS_CLIENT_TOKEN } from '../redis';

export const RATE_LIMIT_KEY_PREFIX = 'rate_limit';

export interface RateLimitConfig {
  /** Unique identifier for the resource being rate-limited (e.g. `merchant:m1:player:p1`) */
  key: string;
  /** Maximum number of requests allowed within the window */
  limit: number;
  /** Sliding window size in seconds */
  windowSec: number;
}

export interface RateLimitResult {
  allowed: boolean;
  /** Requests remaining in the current window */
  remaining: number;
  /** Absolute Unix timestamp (seconds) when the current window expires */
  resetAt: number;
  /** Seconds until the client may retry (0 when allowed) */
  retryAfterSeconds: number;
}

@Injectable()
export class RateLimiterService {
  private readonly _logger = new Logger(RateLimiterService.name);

  constructor(@Inject(REDIS_CLIENT_TOKEN) private readonly _redis: Redis) {}

  /**
   * Performs a sliding window rate-limit check using a Redis sorted set.
   *
   * Uses ZADD/ZCARD over a time-based sorted set so expired entries fall
   * outside the window without a separate cleanup job. The rejected member
   * is removed immediately to avoid inflating the counter on denied requests.
   */
  async checkRateLimit(config: RateLimitConfig): Promise<RateLimitResult> {
    const { key, limit, windowSec } = config;
    const nowMs = Date.now();
    const windowMs = windowSec * 1000;
    const minScore = nowMs - windowMs;
    const redisKey = `${RATE_LIMIT_KEY_PREFIX}:${key}`;
    const member = `${nowMs}:${randomUUID()}`;

    const tx = this._redis.multi();
    tx.zremrangebyscore(redisKey, '-inf', minScore); // drop expired entries
    tx.zadd(redisKey, nowMs, member); // record this request
    tx.zcard(redisKey); // count requests in window
    tx.zrange(redisKey, 0, 0, 'WITHSCORES'); // oldest remaining member for accurate reset time
    tx.pexpire(redisKey, windowMs * 2); // TTL safety net

    const results = await tx.exec();
    const count = Number(results?.[2]?.[1] ?? 1);

    const allowed = count <= limit;
    const remaining = Math.max(0, limit - count);

    // Derive reset time from the oldest entry still in the window for accuracy.
    // Falls back to now + windowSec (approximation) when no entry is available.
    const zrangeResult = results?.[3]?.[1] as string[] | undefined;
    const earliestScoreMsRaw =
      Array.isArray(zrangeResult) && zrangeResult.length >= 2
        ? Number.parseInt(zrangeResult[1], 10)
        : Number.NaN;
    const earliestScoreMs = Number.isFinite(earliestScoreMsRaw)
      ? earliestScoreMsRaw
      : undefined;
    const windowClearsAtMs = earliestScoreMs
      ? earliestScoreMs + windowMs
      : nowMs + windowMs;
    const resetAtSec = Math.ceil(windowClearsAtMs / 1000);
    const retryAfterSeconds = allowed
      ? 0
      : Math.max(0, Math.ceil((windowClearsAtMs - nowMs) / 1000));

    if (!allowed) {
      // Remove the rejected entry so the counter stays accurate
      await this._redis.zrem(redisKey, member);
    }

    this._logger.debug(
      `Rate limit check [${redisKey}]: count=${count}/${limit} allowed=${allowed}`,
    );

    return { allowed, remaining, resetAt: resetAtSec, retryAfterSeconds };
  }

  /**
   * Scans and deletes rate-limit keys matching `pattern` using SCAN
   * (never KEYS) to avoid blocking the Redis event loop.
   */
  async cleanupKeys(pattern: string): Promise<void> {
    let cursor = '0';
    do {
      const [nextCursor, keys] = await this._redis.scan(
        cursor,
        'MATCH',
        `${RATE_LIMIT_KEY_PREFIX}:${pattern}`,
        'COUNT',
        100,
      );
      cursor = nextCursor;
      if (keys.length > 0) {
        await this._redis.del(...keys);
      }
    } while (cursor !== '0');
  }
}
