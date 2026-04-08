import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type Redis from 'ioredis';
import { createHash } from 'node:crypto';

import { REDIS_CLIENT_TOKEN } from '@wtfstudios/common';

import { SessionParams } from '../../common/infrastructure/services/session-context.service';

const DEFAULT_CACHE_TTL_SECONDS = 300;

@Injectable()
export class SessionCacheService {
  private readonly _logger = new Logger(SessionCacheService.name);
  private readonly CACHE_TTL_SECONDS: number;
  private readonly CACHE_PREFIX = 'session:';
  private readonly SESSION_ID_PREFIX = 'session-id:';

  constructor(
    @Inject(REDIS_CLIENT_TOKEN)
    private readonly _redis: Redis,
    configService: ConfigService,
  ) {
    this.CACHE_TTL_SECONDS =
      configService.get<number>('SESSION_CACHE_TTL_SECONDS') ??
      DEFAULT_CACHE_TTL_SECONDS;
  }

  async get(sessionHash: string): Promise<SessionParams | null> {
    try {
      const key = this.getCacheKey(sessionHash);
      const cached = await this._redis.get(key);

      if (!cached) {
        return null;
      }

      return JSON.parse(cached) as SessionParams;
    } catch (error) {
      this._logger.warn('Failed to read session cache', error);
      return null;
    }
  }

  async set(sessionHash: string, params: SessionParams): Promise<void> {
    try {
      const key = this.getCacheKey(sessionHash);
      const idKey = this.getSessionIdKey(params.session_id);
      const payload = JSON.stringify(params);
      await Promise.all([
        this._redis.setex(key, this.CACHE_TTL_SECONDS, payload),
        this._redis.setex(idKey, this.CACHE_TTL_SECONDS, key),
      ]);
    } catch (error) {
      this._logger.warn('Failed to write session cache', error);
    }
  }

  async invalidate(sessionHash: string): Promise<void> {
    try {
      const key = this.getCacheKey(sessionHash);
      await this._redis.del(key);
    } catch (error) {
      this._logger.warn('Failed to invalidate session cache', error);
    }
  }

  async invalidateBySessionId(sessionId: string): Promise<void> {
    try {
      const idKey = this.getSessionIdKey(sessionId);
      const cacheKey = await this._redis.get(idKey);
      if (cacheKey) {
        await this._redis.del(cacheKey, idKey);
      } else {
        await this._redis.del(idKey);
      }
    } catch (error) {
      this._logger.warn('Failed to invalidate session cache by id', error);
    }
  }

  async invalidateForPlayer(playerId: string): Promise<void> {
    try {
      const pattern = `${this.CACHE_PREFIX}*`;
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

        for (const key of keys) {
          const data = await this._redis.get(key);
          if (data) {
            const params = JSON.parse(data) as SessionParams;
            if (params.player_id === playerId) {
              await this._redis.del(key);
            }
          }
        }
      } while (cursor !== '0');
    } catch (error) {
      this._logger.warn('Failed to invalidate player sessions', error);
    }
  }

  async touch(sessionHash: string, sessionId: string): Promise<void> {
    try {
      const key = this.getCacheKey(sessionHash);
      const idKey = this.getSessionIdKey(sessionId);
      await Promise.all([
        this._redis.expire(key, this.CACHE_TTL_SECONDS),
        this._redis.expire(idKey, this.CACHE_TTL_SECONDS),
      ]);
    } catch (error) {
      this._logger.warn('Failed to refresh session cache TTL', error);
    }
  }

  private getCacheKey(sessionHash: string): string {
    const hashKey = createHash('sha256')
      .update(sessionHash)
      .digest('hex')
      .slice(0, 16);
    return `${this.CACHE_PREFIX}${hashKey}`;
  }

  private getSessionIdKey(sessionId: string): string {
    return `${this.SESSION_ID_PREFIX}${sessionId}`;
  }
}
