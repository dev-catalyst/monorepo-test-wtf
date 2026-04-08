import { Currency } from '@wtfstudios/common';

import { SessionParams } from '../../common/infrastructure/services/session-context.service';
import { SessionCacheService } from './session-cache.service';

describe('SessionCacheService', () => {
  let service: SessionCacheService;
  let mockRedis: {
    get: jest.Mock;
    setex: jest.Mock;
    del: jest.Mock;
    expire: jest.Mock;
    scan: jest.Mock;
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue(undefined),
  };

  const sessionHash = 'encrypted-session-hash-abc123';
  const sessionParams: SessionParams = {
    player_id: 'player-123',
    session_id: 'session-456',
    merchant_id: 'merchant-789',
    game_id: 'game-001',
    currency: Currency.USD,
    bet_limits: {
      LOW: { min: 0.1, max: 1000 },
      MEDIUM: { min: 0.1, max: 500 },
      HIGH: { min: 0.1, max: 200 },
    },
  };

  beforeEach(() => {
    mockRedis = {
      get: jest.fn(),
      setex: jest.fn(),
      del: jest.fn(),
      expire: jest.fn(),
      scan: jest.fn(),
    };

    mockConfigService.get.mockReturnValue(undefined);

    service = new SessionCacheService(
      mockRedis as any,
      mockConfigService as any,
    );
  });

  describe('get', () => {
    it('should return cached session params on cache hit', async () => {
      mockRedis.get.mockResolvedValue(JSON.stringify(sessionParams));

      const result = await service.get(sessionHash);

      expect(result).toEqual(sessionParams);
      expect(mockRedis.get).toHaveBeenCalledTimes(1);
    });

    it('should return null on cache miss', async () => {
      mockRedis.get.mockResolvedValue(null);

      const result = await service.get(sessionHash);

      expect(result).toBeNull();
    });

    it('should return null on Redis failure (graceful degradation)', async () => {
      mockRedis.get.mockRejectedValue(new Error('Connection refused'));

      const result = await service.get(sessionHash);

      expect(result).toBeNull();
    });
  });

  describe('set', () => {
    it('should store session params in Redis with TTL', async () => {
      mockRedis.setex.mockResolvedValue('OK');

      await service.set(sessionHash, sessionParams);

      expect(mockRedis.setex).toHaveBeenCalledWith(
        expect.stringMatching(/^session:/),
        300,
        JSON.stringify(sessionParams),
      );
    });

    it('should also write a session-id reverse index pointing at the cache key', async () => {
      mockRedis.setex.mockResolvedValue('OK');

      await service.set(sessionHash, sessionParams);

      const calls = mockRedis.setex.mock.calls;
      const idCall = calls.find(
        ([key]) => key === `session-id:${sessionParams.session_id}`,
      );
      const cacheCall = calls.find(([key]) =>
        String(key).startsWith('session:'),
      );

      expect(idCall).toBeDefined();
      expect(cacheCall).toBeDefined();
      expect(idCall?.[1]).toBe(300);
      expect(idCall?.[2]).toBe(cacheCall?.[0]);
    });

    it('should use custom TTL from config', async () => {
      mockConfigService.get.mockReturnValue(600);
      const customService = new SessionCacheService(
        mockRedis as any,
        mockConfigService as any,
      );
      mockRedis.setex.mockResolvedValue('OK');

      await customService.set(sessionHash, sessionParams);

      expect(mockRedis.setex).toHaveBeenCalledWith(
        expect.any(String),
        600,
        expect.any(String),
      );
    });

    it('should not throw on Redis failure (graceful degradation)', async () => {
      mockRedis.setex.mockRejectedValue(new Error('Connection refused'));

      await expect(
        service.set(sessionHash, sessionParams),
      ).resolves.toBeUndefined();
    });
  });

  describe('invalidate', () => {
    it('should delete the cache key', async () => {
      mockRedis.del.mockResolvedValue(1);

      await service.invalidate(sessionHash);

      expect(mockRedis.del).toHaveBeenCalledWith(
        expect.stringMatching(/^session:/),
      );
    });

    it('should not throw on Redis failure (graceful degradation)', async () => {
      mockRedis.del.mockRejectedValue(new Error('Connection refused'));

      await expect(service.invalidate(sessionHash)).resolves.toBeUndefined();
    });
  });

  describe('invalidateBySessionId', () => {
    it('should look up the reverse index and delete both keys', async () => {
      const cacheKey = 'session:abcdef0123456789';
      mockRedis.get.mockResolvedValue(cacheKey);
      mockRedis.del.mockResolvedValue(2);

      await service.invalidateBySessionId('session-456');

      expect(mockRedis.get).toHaveBeenCalledWith('session-id:session-456');
      expect(mockRedis.del).toHaveBeenCalledWith(
        cacheKey,
        'session-id:session-456',
      );
    });

    it('should only delete the reverse index when no cache key is found', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockRedis.del.mockResolvedValue(0);

      await service.invalidateBySessionId('session-456');

      expect(mockRedis.del).toHaveBeenCalledWith('session-id:session-456');
    });

    it('should not throw on Redis failure (graceful degradation)', async () => {
      mockRedis.get.mockRejectedValue(new Error('Connection refused'));

      await expect(
        service.invalidateBySessionId('session-456'),
      ).resolves.toBeUndefined();
    });
  });

  describe('invalidateForPlayer', () => {
    it('should scan and delete matching player sessions', async () => {
      const key = 'session:abc123';
      mockRedis.scan.mockResolvedValue(['0', [key]]);
      mockRedis.get.mockResolvedValue(JSON.stringify(sessionParams));
      mockRedis.del.mockResolvedValue(1);

      await service.invalidateForPlayer('player-123');

      expect(mockRedis.scan).toHaveBeenCalledWith(
        '0',
        'MATCH',
        'session:*',
        'COUNT',
        100,
      );
      expect(mockRedis.del).toHaveBeenCalledWith(key);
    });

    it('should not delete sessions belonging to other players', async () => {
      const key = 'session:abc123';
      mockRedis.scan.mockResolvedValue(['0', [key]]);
      mockRedis.get.mockResolvedValue(JSON.stringify(sessionParams));

      await service.invalidateForPlayer('other-player');

      expect(mockRedis.del).not.toHaveBeenCalled();
    });

    it('should not throw on Redis failure (graceful degradation)', async () => {
      mockRedis.scan.mockRejectedValue(new Error('Connection refused'));

      await expect(
        service.invalidateForPlayer('player-123'),
      ).resolves.toBeUndefined();
    });
  });

  describe('touch', () => {
    it('should refresh TTL on both the cache key and the session-id reverse index', async () => {
      mockRedis.expire.mockResolvedValue(1);

      await service.touch(sessionHash, sessionParams.session_id);

      const calls = mockRedis.expire.mock.calls;
      expect(calls).toHaveLength(2);
      const cacheCall = calls.find(([key]) =>
        /^session:[a-f0-9]+$/.test(String(key)),
      );
      const idCall = calls.find(
        ([key]) => key === `session-id:${sessionParams.session_id}`,
      );
      expect(cacheCall?.[1]).toBe(300);
      expect(idCall?.[1]).toBe(300);
    });

    it('should not throw on Redis failure (graceful degradation)', async () => {
      mockRedis.expire.mockRejectedValue(new Error('Connection refused'));

      await expect(
        service.touch(sessionHash, sessionParams.session_id),
      ).resolves.toBeUndefined();
    });
  });

  describe('key format', () => {
    it('should produce consistent keys for the same input', async () => {
      mockRedis.get.mockResolvedValue(null);

      await service.get(sessionHash);
      await service.get(sessionHash);

      const [call1] = mockRedis.get.mock.calls[0];
      const [call2] = mockRedis.get.mock.calls[1];
      expect(call1).toBe(call2);
    });

    it('should produce different keys for different inputs', async () => {
      mockRedis.get.mockResolvedValue(null);

      await service.get('hash-a');
      await service.get('hash-b');

      const [call1] = mockRedis.get.mock.calls[0];
      const [call2] = mockRedis.get.mock.calls[1];
      expect(call1).not.toBe(call2);
    });

    describe('bet_limits handling', () => {
      it('should return null when bet_limits is absent (backward compatibility)', async () => {
        const payloadWithoutLimits = {
          player_id: 'player-123',
          session_id: 'session-456',
          merchant_id: 'merchant-789',
          game_id: 'game-001',
          currency: Currency.USD,
          // no bet_limits
        };

        mockRedis.get.mockResolvedValue(JSON.stringify(payloadWithoutLimits));

        const result = await service.get(sessionHash);

        expect(result?.bet_limits ?? null).toBeNull();
      });

      it('should return full risk-level map when bet_limits is present', async () => {
        mockRedis.get.mockResolvedValue(JSON.stringify(sessionParams));

        const result = await service.get(sessionHash);

        expect(result?.bet_limits).toEqual(sessionParams.bet_limits);
      });

      it('should support partial bet_limits (missing MEDIUM)', async () => {
        const partialLimits = {
          player_id: 'player-123',
          session_id: 'session-456',
          merchant_id: 'merchant-789',
          game_id: 'game-001',
          currency: Currency.USD,
          bet_limits: {
            LOW: { min: 0.1, max: 1000 },
            HIGH: { min: 0.1, max: 200 },
          },
        };

        mockRedis.get.mockResolvedValue(JSON.stringify(partialLimits));

        const result = await service.get(sessionHash);

        expect(result?.bet_limits).toEqual(partialLimits.bet_limits);
        expect(result?.bet_limits?.MEDIUM).toBeUndefined();
      });

      it('should handle empty bet_limits safely', async () => {
        const emptyLimits = {
          player_id: 'player-123',
          session_id: 'session-456',
          merchant_id: 'merchant-789',
          game_id: 'game-001',
          currency: Currency.USD,
          bet_limits: {},
        };

        mockRedis.get.mockResolvedValue(JSON.stringify(emptyLimits));

        const result = await service.get(sessionHash);

        expect(result?.bet_limits).toEqual({});
      });
    });
  });
});
