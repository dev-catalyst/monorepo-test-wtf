import { GameSessionActivity } from '../../domain/entities/game-session-activity.entity';
import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';
import { ListGameSessionActivitiesQuery } from './list-game-session-activities.query';

describe('ListGameSessionActivitiesQuery', () => {
  let query: ListGameSessionActivitiesQuery;
  let dbContext: any;

  beforeEach(() => {
    dbContext = {
      gameSessionActivityRepository: {
        list: jest.fn(),
        count: jest.fn(),
      },
    };

    query = new ListGameSessionActivitiesQuery();
    (query as any)._dbContext = dbContext;
  });

  it('returns paginated list of activities', async () => {
    const activities = [
      new GameSessionActivity({
        gameSessionActivityId: 'act-1',
        sessionId: 'session-1',
        activity: GameSessionActivityType.CREATED,
        details: { gameId: 'game-1' },
      }),
      new GameSessionActivity({
        gameSessionActivityId: 'act-2',
        sessionId: 'session-1',
        activity: GameSessionActivityType.BET_PLACED,
        details: { amount: 50 },
      }),
    ];

    dbContext.gameSessionActivityRepository.list.mockResolvedValue(activities);
    dbContext.gameSessionActivityRepository.count.mockResolvedValue(2);

    const result = await query.execute({ page: 1, pageSize: 10 });

    expect(result).toEqual({
      items: [
        {
          id: 'act-1',
          session_id: 'session-1',
          activity: GameSessionActivityType.CREATED,
          details: { gameId: 'game-1' },
        },
        {
          id: 'act-2',
          session_id: 'session-1',
          activity: GameSessionActivityType.BET_PLACED,
          details: { amount: 50 },
        },
      ],
      total: 2,
      page: 1,
      pageSize: 10,
    });
  });

  it('returns empty list when no activities exist', async () => {
    dbContext.gameSessionActivityRepository.list.mockResolvedValue([]);
    dbContext.gameSessionActivityRepository.count.mockResolvedValue(0);

    const result = await query.execute({ page: 1, pageSize: 10 });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('uses default page and pageSize when not provided', async () => {
    dbContext.gameSessionActivityRepository.list.mockResolvedValue([]);
    dbContext.gameSessionActivityRepository.count.mockResolvedValue(0);

    const result = await query.execute({});

    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(50);
  });

  it('passes options through to repository', async () => {
    dbContext.gameSessionActivityRepository.list.mockResolvedValue([]);
    dbContext.gameSessionActivityRepository.count.mockResolvedValue(0);

    const options = { sessionId: 'session-1' } as Partial<GameSessionActivity>;
    await query.execute({ page: 1, pageSize: 10, options });

    expect(dbContext.gameSessionActivityRepository.list).toHaveBeenCalledWith({
      page: 1,
      pageSize: 10,
      options,
    });
    expect(dbContext.gameSessionActivityRepository.count).toHaveBeenCalledWith({
      page: 1,
      pageSize: 10,
      options,
    });
  });
});
