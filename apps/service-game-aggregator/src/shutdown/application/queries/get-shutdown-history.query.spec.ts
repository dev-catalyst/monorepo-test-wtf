import { Shutdown } from '../../domain/entities/shutdown.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { GetShutdownHistoryQuery } from './get-shutdown-history.query';

describe('GetShutdownHistoryQuery', () => {
  let query: GetShutdownHistoryQuery;
  let dbContext: any;

  beforeEach(() => {
    dbContext = {
      shutdownRepository: {
        findHistory: jest.fn(),
      },
    };

    query = new GetShutdownHistoryQuery();
    (query as any)._dbContext = dbContext;
  });

  it('passes filter input to findHistory and returns mapped DTOs', async () => {
    const shutdowns = [
      new Shutdown({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        isActive: false,
        reason: 'maintenance',
      }),
    ];

    dbContext.shutdownRepository.findHistory.mockResolvedValue(shutdowns);

    const input = { level: ShutdownLevel.SYSTEM, isActive: false };
    const result = await query.execute(input);

    expect(dbContext.shutdownRepository.findHistory).toHaveBeenCalledWith(
      input,
    );
    expect(result).toEqual([
      {
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        gameId: undefined,
        merchantId: undefined,
        isActive: false,
        reason: 'maintenance',
      },
    ]);
  });

  it('returns empty array when no history matches', async () => {
    dbContext.shutdownRepository.findHistory.mockResolvedValue([]);

    const result = await query.execute({ level: ShutdownLevel.GAME });

    expect(result).toEqual([]);
  });

  it('works with empty filter input', async () => {
    dbContext.shutdownRepository.findHistory.mockResolvedValue([]);

    const result = await query.execute({});

    expect(dbContext.shutdownRepository.findHistory).toHaveBeenCalledWith({});
    expect(result).toEqual([]);
  });
});
