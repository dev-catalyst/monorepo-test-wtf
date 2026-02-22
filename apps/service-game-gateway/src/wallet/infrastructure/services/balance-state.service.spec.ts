import { BalanceStateService } from './balance-state.service';

describe('BalanceStateService', () => {
  let service: BalanceStateService;
  let mockRedis: {
    get: jest.Mock;
    setex: jest.Mock;
    del: jest.Mock;
  };

  const playerId = 'player-123';
  const merchantId = 'merchant-456';
  const currency = 'USD';
  const expectedKey = `balance:${merchantId}:${playerId}:${currency}`;

  beforeEach(() => {
    mockRedis = {
      get: jest.fn(),
      setex: jest.fn(),
      del: jest.fn(),
    };

    service = new BalanceStateService(mockRedis as any);
  });

  describe('getBalance', () => {
    it('should return cached balance on cache hit', async () => {
      mockRedis.get.mockResolvedValue('5000.50');

      const result = await service.getBalance(playerId, merchantId, currency);

      expect(result).toBe(5000.5);
      expect(mockRedis.get).toHaveBeenCalledWith(expectedKey);
    });

    it('should return null on cache miss', async () => {
      mockRedis.get.mockResolvedValue(null);

      const result = await service.getBalance(playerId, merchantId, currency);

      expect(result).toBeNull();
      expect(mockRedis.get).toHaveBeenCalledWith(expectedKey);
    });

    it('should return null on invalid cached value', async () => {
      mockRedis.get.mockResolvedValue('not-a-number');

      const result = await service.getBalance(playerId, merchantId, currency);

      expect(result).toBeNull();
    });

    it('should return null on Redis failure (graceful degradation)', async () => {
      mockRedis.get.mockRejectedValue(new Error('Connection refused'));

      const result = await service.getBalance(playerId, merchantId, currency);

      expect(result).toBeNull();
    });
  });

  describe('setBalance', () => {
    it('should store balance in Redis with TTL', async () => {
      mockRedis.setex.mockResolvedValue('OK');

      await service.setBalance(playerId, merchantId, currency, 5000.5);

      expect(mockRedis.setex).toHaveBeenCalledWith(expectedKey, 60, '5000.5');
    });

    it('should not throw on Redis failure (graceful degradation)', async () => {
      mockRedis.setex.mockRejectedValue(new Error('Connection refused'));

      await expect(
        service.setBalance(playerId, merchantId, currency, 5000),
      ).resolves.toBeUndefined();
    });
  });

  describe('invalidate', () => {
    it('should delete the cache key', async () => {
      mockRedis.del.mockResolvedValue(1);

      await service.invalidate(playerId, merchantId, currency);

      expect(mockRedis.del).toHaveBeenCalledWith(expectedKey);
    });

    it('should not throw on Redis failure (graceful degradation)', async () => {
      mockRedis.del.mockRejectedValue(new Error('Connection refused'));

      await expect(
        service.invalidate(playerId, merchantId, currency),
      ).resolves.toBeUndefined();
    });
  });

  describe('when Redis client is null', () => {
    let serviceWithoutRedis: BalanceStateService;

    beforeEach(() => {
      serviceWithoutRedis = new BalanceStateService(null as any);
    });

    it('getBalance should return null', async () => {
      const result = await serviceWithoutRedis.getBalance(
        playerId,
        merchantId,
        currency,
      );

      expect(result).toBeNull();
    });

    it('setBalance should be a no-op', async () => {
      await expect(
        serviceWithoutRedis.setBalance(playerId, merchantId, currency, 5000),
      ).resolves.toBeUndefined();
    });

    it('invalidate should be a no-op', async () => {
      await expect(
        serviceWithoutRedis.invalidate(playerId, merchantId, currency),
      ).resolves.toBeUndefined();
    });
  });

  describe('key format', () => {
    it('should build key as balance:{merchantId}:{playerId}:{currency}', async () => {
      mockRedis.get.mockResolvedValue(null);

      await service.getBalance('p1', 'm1', 'EUR');

      expect(mockRedis.get).toHaveBeenCalledWith('balance:m1:p1:EUR');
    });
  });
});
