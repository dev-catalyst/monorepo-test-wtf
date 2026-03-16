import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { REDIS_CLIENT_TOKEN } from '../redis';
import { AuthFailureTrackerService } from './auth-failure-tracker.service';

describe('AuthFailureTrackerService', () => {
  let service: AuthFailureTrackerService;

  const multiMock = {
    zremrangebyscore: jest.fn().mockReturnThis(),
    zadd: jest.fn().mockReturnThis(),
    zcard: jest.fn().mockReturnThis(),
    pexpire: jest.fn().mockReturnThis(),
    exec: jest.fn(),
  };

  const redisMock = {
    multi: jest.fn().mockReturnValue(multiMock),
    get: jest.fn(),
    mget: jest.fn(),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
    zrange: jest.fn().mockResolvedValue([]),
    scan: jest.fn(),
  };

  const configServiceMock = {
    get: jest
      .fn()
      .mockImplementation((_key: string, defaultValue: number) => defaultValue),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    redisMock.multi.mockReturnValue(multiMock);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthFailureTrackerService,
        { provide: REDIS_CLIENT_TOKEN, useValue: redisMock },
        { provide: ConfigService, useValue: configServiceMock },
      ],
    }).compile();

    service = module.get<AuthFailureTrackerService>(AuthFailureTrackerService);
  });

  describe('recordFailure', () => {
    it('should record a failure without blocking when below threshold', async () => {
      // count = 3 (below default threshold of 5)
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 3],
        [null, 1],
      ]);

      await service.recordFailure('merchant:m1:192.0.2.1', { ip: '192.0.2.1' });

      expect(redisMock.set).not.toHaveBeenCalled();
    });

    it('should auto-block when failure count reaches threshold', async () => {
      // count = 5 (meets default threshold)
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 5],
        [null, 1],
      ]);

      await service.recordFailure('merchant:m1:192.0.2.1', { ip: '192.0.2.1' });

      expect(redisMock.set).toHaveBeenCalledWith(
        expect.stringContaining('auth:blocked:merchant:m1:192.0.2.1'),
        expect.stringContaining('Auto-blocked after 5 failed attempts'),
        'EX',
        expect.any(Number),
      );
    });

    it('should auto-block when failure count exceeds threshold', async () => {
      multiMock.exec.mockResolvedValue([
        [null, 0],
        [null, 1],
        [null, 7],
        [null, 1],
      ]);

      await service.recordFailure('session:192.0.2.1');

      expect(redisMock.set).toHaveBeenCalled();
    });
  });

  describe('isBlocked', () => {
    it('should return null when identifier is not blocked', async () => {
      redisMock.get.mockResolvedValue(null);

      const result = await service.isBlocked('merchant:m1:192.0.2.1');

      expect(result).toBeNull();
    });

    it('should return the block record when identifier is blocked', async () => {
      const blockRecord = {
        reason: 'Auto-blocked after 5 failed attempts',
        blockedAt: '2026-03-06T00:00:00.000Z',
        blockedUntil: '2026-03-06T00:15:00.000Z',
      };
      redisMock.get.mockResolvedValue(JSON.stringify(blockRecord));

      const result = await service.isBlocked('merchant:m1:192.0.2.1');

      expect(result).toEqual(blockRecord);
    });

    it('should return null when stored data is malformed JSON', async () => {
      redisMock.get.mockResolvedValue('not-valid-json{');

      const result = await service.isBlocked('merchant:m1:192.0.2.1');

      expect(result).toBeNull();
    });
  });

  describe('blockIdentifier', () => {
    it('should store a block record with TTL in Redis', async () => {
      await service.blockIdentifier(
        'merchant:m1:192.0.2.1',
        'Test block reason',
      );

      expect(redisMock.set).toHaveBeenCalledWith(
        'auth:blocked:merchant:m1:192.0.2.1',
        expect.stringContaining('Test block reason'),
        'EX',
        expect.any(Number),
      );
    });

    it('should include blockedUntil timestamp in the stored record', async () => {
      await service.blockIdentifier('merchant:m1:192.0.2.1', 'reason');

      const storedData = redisMock.set.mock.calls[0][1] as string;
      const record = JSON.parse(storedData);

      expect(record).toHaveProperty('blockedUntil');
      expect(record).toHaveProperty('blockedAt');
      expect(record).toHaveProperty('reason', 'reason');
      expect(new Date(record.blockedUntil).getTime()).toBeGreaterThan(
        Date.now(),
      );
    });
  });

  describe('clearFailures', () => {
    it('should delete the failure sorted set for an identifier', async () => {
      await service.clearFailures('merchant:m1:192.0.2.1');

      expect(redisMock.del).toHaveBeenCalledWith(
        'auth:failures:merchant:m1:192.0.2.1',
      );
    });
  });

  describe('unblock', () => {
    it('should delete the block key for an identifier', async () => {
      await service.unblock('merchant:m1:192.0.2.1');

      expect(redisMock.del).toHaveBeenCalledWith(
        'auth:blocked:merchant:m1:192.0.2.1',
      );
    });
  });

  describe('getFailureHistory', () => {
    it('should return an empty array when no failures exist', async () => {
      redisMock.zrange.mockResolvedValue([]);

      const result = await service.getFailureHistory('merchant:m1:192.0.2.1');

      expect(result).toEqual([]);
      expect(redisMock.zrange).toHaveBeenCalledWith(
        'auth:failures:merchant:m1:192.0.2.1',
        0,
        -1,
      );
    });

    it('should return parsed failure records', async () => {
      const record1 = { timestamp: 1000, metadata: { ip: '192.0.2.1' } };
      const record2 = {
        timestamp: 2000,
        metadata: { ip: '192.0.2.1', endpoint: '/play' },
      };
      redisMock.zrange.mockResolvedValue([
        JSON.stringify(record1),
        JSON.stringify(record2),
      ]);

      const result = await service.getFailureHistory('merchant:m1:192.0.2.1');

      expect(result).toEqual([record1, record2]);
    });

    it('should return a fallback object for malformed records', async () => {
      redisMock.zrange.mockResolvedValue(['invalid-json{']);

      const result = await service.getFailureHistory('merchant:m1:192.0.2.1');

      expect(result).toEqual([{ timestamp: 0, metadata: {} }]);
    });
  });

  describe('getBlockedIdentifiers', () => {
    it('should return empty array when no identifiers are blocked', async () => {
      redisMock.scan.mockResolvedValue(['0', []]);

      const result = await service.getBlockedIdentifiers();

      expect(result).toEqual([]);
    });

    it('should return blocked identifiers with their records', async () => {
      const blockRecord = {
        reason: 'Auto-blocked',
        blockedAt: '2026-03-06T00:00:00.000Z',
        blockedUntil: '2026-03-06T00:15:00.000Z',
      };
      redisMock.scan.mockResolvedValue([
        '0',
        ['auth:blocked:merchant:m1:192.0.2.1'],
      ]);
      redisMock.mget.mockResolvedValue([JSON.stringify(blockRecord)]);

      const result = await service.getBlockedIdentifiers();

      expect(result).toEqual([
        { identifier: 'merchant:m1:192.0.2.1', record: blockRecord },
      ]);
    });

    it('should skip keys with malformed block records', async () => {
      redisMock.scan.mockResolvedValue(['0', ['auth:blocked:badkey']]);
      redisMock.mget.mockResolvedValue(['not-valid-json{']);

      const result = await service.getBlockedIdentifiers();

      expect(result).toEqual([]);
    });
  });
});
