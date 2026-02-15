import { Test, TestingModule } from '@nestjs/testing';

import { ShutdownLevel } from '../../domain';
import { REDIS_CLIENT_TOKEN } from '../redis';
import { ShutdownStateService } from './shutdown-state.service';

describe('ShutdownStateService', () => {
  let service: ShutdownStateService;
  let redis: Record<string, jest.Mock>;

  beforeEach(async () => {
    redis = {
      get: jest.fn().mockResolvedValue(null),
      mget: jest.fn().mockResolvedValue([]),
      del: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShutdownStateService,
        {
          provide: REDIS_CLIENT_TOKEN,
          useValue: redis,
        },
      ],
    }).compile();

    service = module.get<ShutdownStateService>(ShutdownStateService);
  });

  describe('isSystemShutdown', () => {
    it('should return false when no system shutdown key exists', async () => {
      const result = await service.isSystemShutdown();

      expect(result).toEqual({ isShutdown: false });
      expect(redis.get).toHaveBeenCalledWith('shutdown:system');
    });

    it('should return true when system shutdown is active', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify({ isActive: true, reason: 'maintenance' }),
      );

      const result = await service.isSystemShutdown();

      expect(result).toEqual({
        isShutdown: true,
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
      });
    });

    it('should return false when system shutdown is inactive', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify({ isActive: false, reason: 'maintenance' }),
      );

      const result = await service.isSystemShutdown();

      expect(result).toEqual({ isShutdown: false });
    });

    it('should handle corrupted JSON gracefully', async () => {
      redis.get.mockResolvedValue('invalid-json');

      const result = await service.isSystemShutdown();

      expect(result).toEqual({ isShutdown: false });
    });

    it('should fail open when Redis connection is refused', async () => {
      redis.get.mockRejectedValue(new Error('Connection refused'));

      const result = await service.isSystemShutdown();

      expect(result).toEqual({ isShutdown: false });
    });

    it('should fail open when Redis operation times out', async () => {
      redis.get.mockRejectedValue(new Error('Command timed out'));

      const result = await service.isSystemShutdown();

      expect(result).toEqual({ isShutdown: false });
    });
  });

  describe('isShutdown', () => {
    it('should check only system level when no context provided', async () => {
      redis.mget.mockResolvedValue([null]);

      await service.isShutdown();

      expect(redis.mget).toHaveBeenCalledWith('shutdown:system');
    });

    it('should check system and game levels when gameId provided', async () => {
      redis.mget.mockResolvedValue([null, null]);

      await service.isShutdown('game-1');

      expect(redis.mget).toHaveBeenCalledWith(
        'shutdown:system',
        'shutdown:game:game-1',
      );
    });

    it('should check system and merchant levels when merchantId provided', async () => {
      redis.mget.mockResolvedValue([null, null]);

      await service.isShutdown(undefined, 'merchant-1');

      expect(redis.mget).toHaveBeenCalledWith(
        'shutdown:system',
        'shutdown:merchant:merchant-1',
      );
    });

    it('should check all four levels when both gameId and merchantId provided', async () => {
      redis.mget.mockResolvedValue([null, null, null, null]);

      await service.isShutdown('game-1', 'merchant-1');

      expect(redis.mget).toHaveBeenCalledWith(
        'shutdown:system',
        'shutdown:game:game-1',
        'shutdown:merchant:merchant-1',
        'shutdown:game:game-1:merchant:merchant-1',
      );
    });

    it('should return first active shutdown found (system takes priority)', async () => {
      const active = JSON.stringify({ isActive: true, reason: 'system down' });
      redis.mget.mockResolvedValue([active, active, active, active]);

      const result = await service.isShutdown('game-1', 'merchant-1');

      expect(result).toEqual({
        isShutdown: true,
        level: ShutdownLevel.SYSTEM,
        reason: 'system down',
      });
    });

    it('should return game-level shutdown when system is clear', async () => {
      redis.mget.mockResolvedValue([
        null,
        JSON.stringify({ isActive: true, reason: 'game issue' }),
        null,
        null,
      ]);

      const result = await service.isShutdown('game-1', 'merchant-1');

      expect(result).toEqual({
        isShutdown: true,
        level: ShutdownLevel.GAME,
        reason: 'game issue',
      });
    });

    it('should return merchant-level shutdown', async () => {
      redis.mget.mockResolvedValue([
        null,
        null,
        JSON.stringify({ isActive: true, reason: 'merchant blocked' }),
        null,
      ]);

      const result = await service.isShutdown('game-1', 'merchant-1');

      expect(result).toEqual({
        isShutdown: true,
        level: ShutdownLevel.MERCHANT,
        reason: 'merchant blocked',
      });
    });

    it('should return game-merchant-level shutdown', async () => {
      redis.mget.mockResolvedValue([
        null,
        null,
        null,
        JSON.stringify({ isActive: true, reason: 'combo blocked' }),
      ]);

      const result = await service.isShutdown('game-1', 'merchant-1');

      expect(result).toEqual({
        isShutdown: true,
        level: ShutdownLevel.GAME_MERCHANT,
        reason: 'combo blocked',
      });
    });

    it('should return false when no shutdown is active', async () => {
      redis.mget.mockResolvedValue([null, null, null, null]);

      const result = await service.isShutdown('game-1', 'merchant-1');

      expect(result).toEqual({ isShutdown: false });
    });

    it('should skip corrupted entries and continue checking', async () => {
      redis.mget.mockResolvedValue([
        'invalid-json',
        JSON.stringify({ isActive: true, reason: 'game blocked' }),
      ]);

      const result = await service.isShutdown('game-1');

      expect(redis.del).toHaveBeenCalledWith('shutdown:system');
      expect(result).toEqual({
        isShutdown: true,
        level: ShutdownLevel.GAME,
        reason: 'game blocked',
      });
    });

    it('should fail open when Redis connection is refused', async () => {
      redis.mget.mockRejectedValue(new Error('Connection refused'));

      const result = await service.isShutdown('game-1', 'merchant-1');

      expect(result).toEqual({ isShutdown: false });
    });

    it('should fail open when Redis operation times out', async () => {
      redis.mget.mockRejectedValue(new Error('Command timed out'));

      const result = await service.isShutdown('game-1', 'merchant-1');

      expect(result).toEqual({ isShutdown: false });
    });
  });
});
