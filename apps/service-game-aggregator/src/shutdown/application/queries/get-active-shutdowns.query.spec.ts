import { Shutdown } from '../../domain/entities/shutdown.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { GetActiveShutdownsQuery } from './get-active-shutdowns.query';

describe('GetActiveShutdownsQuery', () => {
  let query: GetActiveShutdownsQuery;
  let dbContext: any;

  beforeEach(() => {
    dbContext = {
      shutdownRepository: {
        findAllActive: jest.fn(),
      },
    };

    query = new GetActiveShutdownsQuery();
    (query as any)._dbContext = dbContext;
  });

  it('returns mapped shutdown DTOs from findAllActive', async () => {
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

    const result = await query.execute(undefined as any);

    expect(result).toEqual([
      {
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        gameId: undefined,
        merchantId: undefined,
        isActive: true,
        reason: 'maintenance',
      },
      {
        shutdownId: 'sd-2',
        level: ShutdownLevel.GAME,
        gameId: 'game-1',
        merchantId: undefined,
        isActive: true,
        reason: 'game issue',
      },
    ]);
  });

  it('returns empty array when no active shutdowns exist', async () => {
    dbContext.shutdownRepository.findAllActive.mockResolvedValue([]);

    const result = await query.execute(undefined as any);

    expect(result).toEqual([]);
  });
});
