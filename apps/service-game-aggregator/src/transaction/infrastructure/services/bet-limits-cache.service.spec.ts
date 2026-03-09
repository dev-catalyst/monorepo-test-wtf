import { BetLimitsCacheService } from './bet-limits-cache.service';

describe('BetLimitsCacheService', () => {
  let service: BetLimitsCacheService;
  let mockRedis: {
    get: jest.Mock;
    setex: jest.Mock;
    del: jest.Mock;
  };

  const cacheKey = {
    merchantId: 'merchant-1',
    gameId: 'game-1',
    currency: 'USD',
  };
  const expectedRedisKey = 'bet_limits:merchant-1:game-1:USD';

  beforeEach(() => {
    mockRedis = {
      get: jest.fn(),
      setex: jest.fn(),
      del: jest.fn(),
    };

    service = new BetLimitsCacheService(mockRedis as any);
  });

  describe('getEffectiveBetLimits', () => {
    it('returns parsed limits on cache hit', async () => {
      const limits = { minBet: 1, maxBet: 1000 };
      mockRedis.get.mockResolvedValue(JSON.stringify(limits));

      const result = await service.getEffectiveBetLimits(cacheKey);

      expect(result).toEqual(limits);
      expect(mockRedis.get).toHaveBeenCalledWith(expectedRedisKey);
    });

    it('returns null on cache miss', async () => {
      mockRedis.get.mockResolvedValue(null);

      const result = await service.getEffectiveBetLimits(cacheKey);

      expect(result).toBeNull();
    });

    it('returns null and deletes key on invalid JSON', async () => {
      mockRedis.get.mockResolvedValue('not-json');

      const result = await service.getEffectiveBetLimits(cacheKey);

      expect(result).toBeNull();
      expect(mockRedis.del).toHaveBeenCalledWith(expectedRedisKey);
    });

    it('returns null on Redis error (fail open)', async () => {
      mockRedis.get.mockRejectedValue(new Error('connection lost'));

      const result = await service.getEffectiveBetLimits(cacheKey);

      expect(result).toBeNull();
    });
  });

  describe('setEffectiveBetLimits', () => {
    it('stores limits with TTL', async () => {
      const limits = { minBet: 1, maxBet: 1000 };

      await service.setEffectiveBetLimits(cacheKey, limits);

      expect(mockRedis.setex).toHaveBeenCalledWith(
        expectedRedisKey,
        300,
        JSON.stringify(limits),
      );
    });
  });

  describe('invalidateEffectiveBetLimits', () => {
    it('deletes the cache key', async () => {
      await service.invalidateEffectiveBetLimits(cacheKey);

      expect(mockRedis.del).toHaveBeenCalledWith(expectedRedisKey);
    });
  });
});
