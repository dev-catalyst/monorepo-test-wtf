import { ListGamesQuery } from './list-games.query';

describe('ListGamesQuery', () => {
  let query: ListGamesQuery;
  let dbContext: any;

  beforeEach(() => {
    dbContext = {
      gameRepository: {
        list: jest.fn(),
        count: jest.fn(),
      },
    };

    query = new ListGamesQuery();
    (query as any)._dbContext = dbContext;
  });

  it('returns paginated list of games', async () => {
    const games = [
      {
        gameId: 'game-1',
        name: 'Game One',
        image: 'img1.png',
        type: 'slots',
        currencies: ['EUR'],
      },
      {
        gameId: 'game-2',
        name: 'Game Two',
        image: 'img2.png',
        type: 'table',
        currencies: ['USD', 'EUR'],
      },
    ];

    dbContext.gameRepository.list.mockResolvedValue(games);
    dbContext.gameRepository.count.mockResolvedValue(2);

    const result = await query.execute({ page: 1, pageSize: 10 });

    expect(result).toEqual({
      items: [
        {
          id: 'game-1',
          name: 'Game One',
          image: 'img1.png',
          type: 'slots',
          currencies: ['EUR'],
        },
        {
          id: 'game-2',
          name: 'Game Two',
          image: 'img2.png',
          type: 'table',
          currencies: ['USD', 'EUR'],
        },
      ],
      total: 2,
      page: 1,
      pageSize: 10,
    });
  });

  it('returns empty list when no games exist', async () => {
    dbContext.gameRepository.list.mockResolvedValue([]);
    dbContext.gameRepository.count.mockResolvedValue(0);

    const result = await query.execute({ page: 1, pageSize: 10 });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('uses default page and pageSize when not provided', async () => {
    dbContext.gameRepository.list.mockResolvedValue([]);
    dbContext.gameRepository.count.mockResolvedValue(0);

    const result = await query.execute({});

    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(10);
  });

  it('maps gameId to id in the output', async () => {
    dbContext.gameRepository.list.mockResolvedValue([
      {
        gameId: 'game-123',
        name: 'Test',
        image: 'test.png',
        type: 'slots',
        currencies: [],
      },
    ]);
    dbContext.gameRepository.count.mockResolvedValue(1);

    const result = await query.execute({ page: 1, pageSize: 10 });

    expect(result.items[0].id).toBe('game-123');
  });
});
