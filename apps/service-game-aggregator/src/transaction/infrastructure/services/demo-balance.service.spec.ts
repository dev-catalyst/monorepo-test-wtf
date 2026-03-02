import { DemoBalanceService } from './demo-balance.service';

describe('DemoBalanceService', () => {
  let service: DemoBalanceService;
  let mockRedis: {
    get: jest.Mock;
    set: jest.Mock;
    incrbyfloat: jest.Mock;
    expire: jest.Mock;
  };

  beforeEach(() => {
    mockRedis = {
      get: jest.fn(),
      set: jest.fn(),
      incrbyfloat: jest.fn(),
      expire: jest.fn(),
    };

    service = new DemoBalanceService(mockRedis as any);
  });

  describe('getBalance', () => {
    it('should return parsed balance on cache hit', async () => {
      mockRedis.get.mockResolvedValue('9500.5');

      const result = await service.getBalance('session-1');

      expect(result).toBe(9500.5);
      expect(mockRedis.get).toHaveBeenCalledWith('demo-balance:session-1');
    });

    it('should return null on cache miss', async () => {
      mockRedis.get.mockResolvedValue(null);

      const result = await service.getBalance('session-1');

      expect(result).toBeNull();
    });

    it('should return null for invalid cached value', async () => {
      mockRedis.get.mockResolvedValue('not-a-number');

      const result = await service.getBalance('session-1');

      expect(result).toBeNull();
    });

    it('should return null on Redis error', async () => {
      mockRedis.get.mockRejectedValue(new Error('connection lost'));

      const result = await service.getBalance('session-1');

      expect(result).toBeNull();
    });
  });

  describe('setBalance', () => {
    it('should set balance with TTL', async () => {
      await service.setBalance('session-1', 9500);

      expect(mockRedis.set).toHaveBeenCalledWith(
        'demo-balance:session-1',
        '9500',
        'EX',
        1800,
      );
    });

    it('should not throw on Redis error', async () => {
      mockRedis.set.mockRejectedValue(new Error('connection lost'));

      await expect(
        service.setBalance('session-1', 9500),
      ).resolves.toBeUndefined();
    });
  });

  describe('adjustBalance', () => {
    it('should apply delta atomically via INCRBYFLOAT and refresh TTL', async () => {
      mockRedis.incrbyfloat.mockResolvedValue('9450');
      mockRedis.expire.mockResolvedValue(1);

      const result = await service.adjustBalance('session-1', -50);

      expect(result).toBe(9450);
      expect(mockRedis.incrbyfloat).toHaveBeenCalledWith(
        'demo-balance:session-1',
        -50,
      );
      expect(mockRedis.expire).toHaveBeenCalledWith(
        'demo-balance:session-1',
        1800,
      );
    });

    it('should handle positive delta', async () => {
      mockRedis.incrbyfloat.mockResolvedValue('10100');
      mockRedis.expire.mockResolvedValue(1);

      const result = await service.adjustBalance('session-1', 100);

      expect(result).toBe(10100);
    });
  });
});
