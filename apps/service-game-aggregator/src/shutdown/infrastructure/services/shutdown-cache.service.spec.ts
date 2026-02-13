import { Shutdown } from '../../domain/entities/shutdown.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { ShutdownCacheService } from './shutdown-cache.service';

describe('ShutdownCacheService', () => {
  let service: ShutdownCacheService;
  let redis: any;
  let dbContext: any;

  beforeEach(() => {
    redis = {
      setex: jest.fn(),
      del: jest.fn(),
      get: jest.fn(),
    };

    dbContext = {
      shutdownRepository: {
        findAllActive: jest.fn(),
      },
    };

    service = new ShutdownCacheService(redis, dbContext);
  });

  describe('setShutdown', () => {
    it('stores active SYSTEM shutdown in Redis with correct key and TTL', async () => {
      const shutdown = new Shutdown({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        isActive: true,
        reason: 'maintenance',
      });

      await service.setShutdown(shutdown);

      expect(redis.setex).toHaveBeenCalledWith(
        'shutdown:system',
        300,
        JSON.stringify({ isActive: true, reason: 'maintenance' }),
      );
    });

    it('stores active GAME shutdown with correct key', async () => {
      const shutdown = new Shutdown({
        shutdownId: 'sd-2',
        level: ShutdownLevel.GAME,
        gameId: 'game-1',
        isActive: true,
        reason: 'game issue',
      });

      await service.setShutdown(shutdown);

      expect(redis.setex).toHaveBeenCalledWith(
        'shutdown:game:game-1',
        300,
        expect.any(String),
      );
    });

    it('stores active MERCHANT shutdown with correct key', async () => {
      const shutdown = new Shutdown({
        shutdownId: 'sd-3',
        level: ShutdownLevel.MERCHANT,
        merchantId: 'merchant-1',
        isActive: true,
        reason: 'merchant issue',
      });

      await service.setShutdown(shutdown);

      expect(redis.setex).toHaveBeenCalledWith(
        'shutdown:merchant:merchant-1',
        300,
        expect.any(String),
      );
    });

    it('stores active GAME_MERCHANT shutdown with correct key', async () => {
      const shutdown = new Shutdown({
        shutdownId: 'sd-4',
        level: ShutdownLevel.GAME_MERCHANT,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        isActive: true,
        reason: 'specific issue',
      });

      await service.setShutdown(shutdown);

      expect(redis.setex).toHaveBeenCalledWith(
        'shutdown:game:game-1:merchant:merchant-1',
        300,
        expect.any(String),
      );
    });

    it('removes cache entry instead of storing when shutdown is inactive', async () => {
      const shutdown = new Shutdown({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        isActive: false,
        reason: 'maintenance',
      });

      await service.setShutdown(shutdown);

      expect(redis.setex).not.toHaveBeenCalled();
      expect(redis.del).toHaveBeenCalledWith('shutdown:system');
    });

    it('throws when GAME level used without gameId', async () => {
      const shutdown = new Shutdown({
        level: ShutdownLevel.GAME,
        isActive: true,
        reason: 'issue',
      });

      await expect(service.setShutdown(shutdown)).rejects.toThrow(
        'gameId is required',
      );
    });

    it('throws when MERCHANT level used without merchantId', async () => {
      const shutdown = new Shutdown({
        level: ShutdownLevel.MERCHANT,
        isActive: true,
        reason: 'issue',
      });

      await expect(service.setShutdown(shutdown)).rejects.toThrow(
        'merchantId is required',
      );
    });
  });

  describe('clearShutdown', () => {
    it('deletes the correct Redis key for SYSTEM level', async () => {
      await service.clearShutdown(ShutdownLevel.SYSTEM);

      expect(redis.del).toHaveBeenCalledWith('shutdown:system');
    });

    it('deletes the correct Redis key for GAME level', async () => {
      await service.clearShutdown(ShutdownLevel.GAME, 'game-1');

      expect(redis.del).toHaveBeenCalledWith('shutdown:game:game-1');
    });

    it('deletes the correct Redis key for MERCHANT level', async () => {
      await service.clearShutdown(
        ShutdownLevel.MERCHANT,
        undefined,
        'merchant-1',
      );

      expect(redis.del).toHaveBeenCalledWith('shutdown:merchant:merchant-1');
    });

    it('deletes the correct Redis key for GAME_MERCHANT level', async () => {
      await service.clearShutdown(
        ShutdownLevel.GAME_MERCHANT,
        'game-1',
        'merchant-1',
      );

      expect(redis.del).toHaveBeenCalledWith(
        'shutdown:game:game-1:merchant:merchant-1',
      );
    });
  });

  describe('isShutdown', () => {
    it('returns isShutdown:true when SYSTEM shutdown is cached', async () => {
      redis.get.mockResolvedValue(
        JSON.stringify({ isActive: true, reason: 'maintenance' }),
      );

      const result = await service.isShutdown('game-1', 'merchant-1');

      expect(result).toEqual({
        isShutdown: true,
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
      });
    });

    it('checks GAME key when gameId is provided', async () => {
      redis.get
        .mockResolvedValueOnce(null) // system
        .mockResolvedValueOnce(
          JSON.stringify({ isActive: true, reason: 'game issue' }),
        ); // game

      const result = await service.isShutdown('game-1');

      expect(result).toEqual({
        isShutdown: true,
        level: ShutdownLevel.GAME,
        reason: 'game issue',
      });
    });

    it('checks MERCHANT key when merchantId is provided', async () => {
      redis.get
        .mockResolvedValueOnce(null) // system
        .mockResolvedValueOnce(
          JSON.stringify({ isActive: true, reason: 'merchant issue' }),
        ); // merchant

      const result = await service.isShutdown(undefined, 'merchant-1');

      expect(result).toEqual({
        isShutdown: true,
        level: ShutdownLevel.MERCHANT,
        reason: 'merchant issue',
      });
    });

    it('checks GAME_MERCHANT key when both gameId and merchantId are provided', async () => {
      redis.get
        .mockResolvedValueOnce(null) // system
        .mockResolvedValueOnce(null) // game
        .mockResolvedValueOnce(null) // merchant
        .mockResolvedValueOnce(
          JSON.stringify({ isActive: true, reason: 'specific issue' }),
        ); // game_merchant

      const result = await service.isShutdown('game-1', 'merchant-1');

      expect(result).toEqual({
        isShutdown: true,
        level: ShutdownLevel.GAME_MERCHANT,
        reason: 'specific issue',
      });
    });

    it('returns isShutdown:false when no cached shutdown found', async () => {
      redis.get.mockResolvedValue(null);

      const result = await service.isShutdown('game-1', 'merchant-1');

      expect(result).toEqual({ isShutdown: false });
    });

    it('skips corrupted cache entries and deletes them', async () => {
      redis.get.mockResolvedValueOnce('invalid json{').mockResolvedValue(null);

      const result = await service.isShutdown();

      expect(redis.del).toHaveBeenCalledWith('shutdown:system');
      expect(result).toEqual({ isShutdown: false });
    });

    it('skips entries where isActive is falsy', async () => {
      redis.get
        .mockResolvedValueOnce(
          JSON.stringify({ isActive: false, reason: 'old' }),
        )
        .mockResolvedValue(null);

      const result = await service.isShutdown();

      expect(result).toEqual({ isShutdown: false });
    });

    it('does not check GAME key when gameId is not provided', async () => {
      redis.get.mockResolvedValue(null);

      await service.isShutdown(undefined, 'merchant-1');

      // Should only check system + merchant = 2 calls
      expect(redis.get).toHaveBeenCalledTimes(2);
    });

    it('does not check GAME_MERCHANT key when only gameId is provided', async () => {
      redis.get.mockResolvedValue(null);

      await service.isShutdown('game-1');

      // Should only check system + game = 2 calls
      expect(redis.get).toHaveBeenCalledTimes(2);
    });
  });

  describe('syncFromDatabase', () => {
    it('fetches all active shutdowns and caches each one', async () => {
      const shutdowns = [
        new Shutdown({
          shutdownId: 'sd-1',
          level: ShutdownLevel.SYSTEM,
          isActive: true,
          reason: 'maintenance',
        }),
        new Shutdown({
          shutdownId: 'sd-2',
          level: ShutdownLevel.GAME,
          gameId: 'game-1',
          isActive: true,
          reason: 'game issue',
        }),
      ];

      dbContext.shutdownRepository.findAllActive.mockResolvedValue(shutdowns);

      await service.syncFromDatabase();

      expect(redis.setex).toHaveBeenCalledTimes(2);
      expect(redis.setex).toHaveBeenCalledWith(
        'shutdown:system',
        300,
        expect.any(String),
      );
      expect(redis.setex).toHaveBeenCalledWith(
        'shutdown:game:game-1',
        300,
        expect.any(String),
      );
    });

    it('handles empty database (no active shutdowns)', async () => {
      dbContext.shutdownRepository.findAllActive.mockResolvedValue([]);

      await service.syncFromDatabase();

      expect(redis.setex).not.toHaveBeenCalled();
    });
  });
});
