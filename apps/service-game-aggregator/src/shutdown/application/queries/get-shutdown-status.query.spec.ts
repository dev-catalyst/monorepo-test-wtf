import { Shutdown } from '../../domain/entities/shutdown.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { GetShutdownStatusQuery } from './get-shutdown-status.query';

describe('GetShutdownStatusQuery', () => {
  let query: GetShutdownStatusQuery;
  let shutdownCache: any;
  let dbContext: any;

  beforeEach(() => {
    shutdownCache = {
      isShutdown: jest.fn(),
    };

    dbContext = {
      shutdownRepository: {
        findAllActive: jest.fn(),
      },
    };

    query = new GetShutdownStatusQuery(shutdownCache);
    (query as any)._dbContext = dbContext;
  });

  describe('when both gameId AND merchantId are provided', () => {
    it('delegates to cache isShutdown and returns its result', async () => {
      const cacheResult = {
        isShutdown: true,
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
      };
      shutdownCache.isShutdown.mockResolvedValue(cacheResult);

      const result = await query.execute({
        gameId: 'game-1',
        merchantId: 'merchant-1',
      });

      expect(shutdownCache.isShutdown).toHaveBeenCalledWith(
        'game-1',
        'merchant-1',
      );
      expect(dbContext.shutdownRepository.findAllActive).not.toHaveBeenCalled();
      expect(result).toEqual(cacheResult);
    });

    it('returns isShutdown:false from cache when no shutdown active', async () => {
      shutdownCache.isShutdown.mockResolvedValue({ isShutdown: false });

      const result = await query.execute({
        gameId: 'game-1',
        merchantId: 'merchant-1',
      });

      expect(result).toEqual({ isShutdown: false });
    });
  });

  describe('when gameId or merchantId is missing', () => {
    it('fetches from DB and returns shutdowns when active shutdowns exist', async () => {
      const shutdowns = [
        new Shutdown({
          shutdownId: 'sd-1',
          level: ShutdownLevel.SYSTEM,
          isActive: true,
          reason: 'maintenance',
        }),
      ];

      dbContext.shutdownRepository.findAllActive.mockResolvedValue(shutdowns);

      const result = await query.execute({ gameId: 'game-1' });

      expect(shutdownCache.isShutdown).not.toHaveBeenCalled();
      expect(result).toEqual({
        isShutdown: true,
        shutdowns: [
          {
            shutdownId: 'sd-1',
            level: ShutdownLevel.SYSTEM,
            gameId: undefined,
            merchantId: undefined,
            isActive: true,
            reason: 'maintenance',
          },
        ],
      });
    });

    it('returns isShutdown:false with empty shutdowns when none active', async () => {
      dbContext.shutdownRepository.findAllActive.mockResolvedValue([]);

      const result = await query.execute({ merchantId: 'merchant-1' });

      expect(result).toEqual({
        isShutdown: false,
        shutdowns: [],
      });
    });

    it('fetches from DB when neither gameId nor merchantId provided', async () => {
      dbContext.shutdownRepository.findAllActive.mockResolvedValue([]);

      const result = await query.execute({});

      expect(shutdownCache.isShutdown).not.toHaveBeenCalled();
      expect(dbContext.shutdownRepository.findAllActive).toHaveBeenCalled();
      expect(result).toEqual({
        isShutdown: false,
        shutdowns: [],
      });
    });
  });
});
