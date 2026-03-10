import { Test, TestingModule } from '@nestjs/testing';

import { REDIS_CLIENT_TOKEN } from '../redis';
import { RateLimiterService } from './rate-limiter.service';

describe('RateLimiterService', () => {
  let service: RateLimiterService;

  const multiMock = {
    zremrangebyscore: jest.fn().mockReturnThis(),
    zadd: jest.fn().mockReturnThis(),
    zcard: jest.fn().mockReturnThis(),
    zrange: jest.fn().mockReturnThis(),
    pexpire: jest.fn().mockReturnThis(),
    exec: jest.fn(),
  };

  const redisMock = {
    multi: jest.fn().mockReturnValue(multiMock),
    zrem: jest.fn().mockResolvedValue(1),
    scan: jest.fn(),
    del: jest.fn().mockResolvedValue(1),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    redisMock.multi.mockReturnValue(multiMock);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RateLimiterService,
        { provide: REDIS_CLIENT_TOKEN, useValue: redisMock },
      ],
    }).compile();

    service = module.get<RateLimiterService>(RateLimiterService);
  });

  describe('checkRateLimit', () => {
    it('should allow request when count is under limit', async () => {
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 3],
        [null, []],
        [null, 1],
      ]);

      const result = await service.checkRateLimit({
        key: 'merchant:m1:player:p1',
        limit: 10,
        windowSec: 60,
      });

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(7);
      expect(redisMock.zrem).not.toHaveBeenCalled();
    });

    it('should allow the last request when count equals limit', async () => {
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 10],
        [null, []],
        [null, 1],
      ]);

      const result = await service.checkRateLimit({
        key: 'merchant:m1:player:p1',
        limit: 10,
        windowSec: 60,
      });

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(0);
      expect(redisMock.zrem).not.toHaveBeenCalled();
    });

    it('should deny request when count exceeds limit', async () => {
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 15],
        [null, []],
        [null, 1],
      ]);

      const result = await service.checkRateLimit({
        key: 'merchant:m1:player:p1',
        limit: 10,
        windowSec: 60,
      });

      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it('should remove denied member from sorted set', async () => {
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 11],
        [null, []],
        [null, 1],
      ]);

      await service.checkRateLimit({
        key: 'merchant:m1:player:p1',
        limit: 10,
        windowSec: 60,
      });

      expect(redisMock.zrem).toHaveBeenCalledWith(
        expect.stringContaining('rate_limit:merchant:m1:player:p1'),
        expect.any(String),
      );
    });

    it('should use ZREMRANGEBYSCORE for sliding window (expire old entries)', async () => {
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 1],
        [null, []],
        [null, 1],
      ]);

      await service.checkRateLimit({ key: 'test', limit: 5, windowSec: 30 });

      expect(multiMock.zremrangebyscore).toHaveBeenCalledWith(
        expect.stringContaining('rate_limit:test'),
        '-inf',
        expect.any(Number),
      );
    });

    it('should derive resetAt from oldest member score when ZRANGE returns a result', async () => {
      const oldestMs = Date.now() - 10000; // oldest request was 10 seconds ago
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 1],
        [null, [String(oldestMs), String(oldestMs)]],
        [null, 1],
      ]);

      const result = await service.checkRateLimit({
        key: 'test',
        limit: 5,
        windowSec: 30,
      });

      const expected = Math.ceil((oldestMs + 30000) / 1000);
      expect(result.resetAt).toBe(expected);
    });

    it('should fall back to now+windowSec for resetAt when ZRANGE returns empty', async () => {
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 1],
        [null, []],
        [null, 1],
      ]);
      const before = Math.floor(Date.now() / 1000);

      const result = await service.checkRateLimit({
        key: 'test',
        limit: 5,
        windowSec: 30,
      });

      expect(result.resetAt).toBeGreaterThanOrEqual(before + 30);
    });

    it('should fall back to count=1 when multi.exec() returns null', async () => {
      multiMock.exec.mockResolvedValue(null);

      const result = await service.checkRateLimit({
        key: 'test',
        limit: 5,
        windowSec: 30,
      });

      // count = null?.[2]?.[1] ?? 1 = 1 (under limit, so allowed)
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4);
    });

    it('should fall back to count=1 when multi result entry is null', async () => {
      // results[2] is null — simulates a failed individual command in the transaction
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        null,
        [null, []],
        [null, 1],
      ]);

      const result = await service.checkRateLimit({
        key: 'test',
        limit: 5,
        windowSec: 30,
      });

      // count = results?.[2]?.[1] ?? 1 = null?.[1] ?? 1 = undefined ?? 1 = 1
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4);
    });
  });

  describe('cleanupKeys', () => {
    it('should use SCAN (not KEYS) to find matching keys', async () => {
      redisMock.scan.mockResolvedValueOnce([
        '0',
        ['rate_limit:merchant:m1', 'rate_limit:merchant:m2'],
      ]);

      await service.cleanupKeys('merchant:*');

      expect(redisMock.scan).toHaveBeenCalledWith(
        '0',
        'MATCH',
        'rate_limit:merchant:*',
        'COUNT',
        100,
      );
    });

    it('should delete all found keys', async () => {
      redisMock.scan.mockResolvedValueOnce([
        '0',
        ['rate_limit:merchant:m1', 'rate_limit:merchant:m2'],
      ]);

      await service.cleanupKeys('merchant:*');

      expect(redisMock.del).toHaveBeenCalledWith(
        'rate_limit:merchant:m1',
        'rate_limit:merchant:m2',
      );
    });

    it('should not call del when no keys are found', async () => {
      redisMock.scan.mockResolvedValueOnce(['0', []]);

      await service.cleanupKeys('merchant:*');

      expect(redisMock.del).not.toHaveBeenCalled();
    });

    it('should paginate through SCAN cursor until done', async () => {
      redisMock.scan
        .mockResolvedValueOnce(['42', ['rate_limit:merchant:m1']])
        .mockResolvedValueOnce(['0', ['rate_limit:merchant:m2']]);

      await service.cleanupKeys('merchant:*');

      expect(redisMock.scan).toHaveBeenCalledTimes(2);
      expect(redisMock.del).toHaveBeenCalledTimes(2);
    });
  });
});
