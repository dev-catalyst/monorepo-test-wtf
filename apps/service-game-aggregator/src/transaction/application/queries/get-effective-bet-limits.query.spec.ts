import { GetEffectiveBetLimitsQuery } from './get-effective-bet-limits.query';

describe('GetEffectiveBetLimitsQuery', () => {
  let query: GetEffectiveBetLimitsQuery;
  let dbContext: any;
  let betLimitsCache: any;

  const DEFAULT_INPUT = {
    merchantId: 'merchant-1',
    gameId: 'game-1',
  };

  beforeEach(() => {
    dbContext = {
      merchantGameRepository: {
        get: jest.fn(),
      },
      gameRepository: {
        get: jest.fn(),
      },
    };

    betLimitsCache = {
      getEffectiveBetLimits: jest.fn(),
      setEffectiveBetLimits: jest.fn(),
    };

    query = new GetEffectiveBetLimitsQuery(betLimitsCache);
    (query as any)._dbContext = dbContext;
  });

  it('returns cached limits when available', async () => {
    const cached = { minBet: 1, maxBet: 500 };
    betLimitsCache.getEffectiveBetLimits.mockResolvedValue(cached);

    const result = await query.execute(DEFAULT_INPUT);

    expect(result).toBe(cached);
    expect(dbContext.merchantGameRepository.get).not.toHaveBeenCalled();
    expect(dbContext.gameRepository.get).not.toHaveBeenCalled();
  });

  it('returns merchant game limits and caches them', async () => {
    betLimitsCache.getEffectiveBetLimits.mockResolvedValue(null);
    dbContext.merchantGameRepository.get.mockResolvedValue({
      minBet: 5,
      maxBet: 500,
      betLimits: {
        LOW: { min: 5, max: 500 },
        MEDIUM: { min: 5, max: 300 },
        HIGH: { min: 5, max: 100 },
      },
    });

    const result = await query.execute(DEFAULT_INPUT);

    expect(result).toEqual({
      minBet: 5,
      maxBet: 500,
      betLimits: {
        LOW: { min: 5, max: 500 },
        MEDIUM: { min: 5, max: 300 },
        HIGH: { min: 5, max: 100 },
      },
    });
    expect(betLimitsCache.setEffectiveBetLimits).toHaveBeenCalledWith(
      { merchantId: 'merchant-1', gameId: 'game-1' },
      {
        minBet: 5,
        maxBet: 500,
        betLimits: {
          LOW: { min: 5, max: 500 },
          MEDIUM: { min: 5, max: 300 },
          HIGH: { min: 5, max: 100 },
        },
      },
    );
    expect(dbContext.gameRepository.get).not.toHaveBeenCalled();
  });

  it('falls back to game config when no merchant config', async () => {
    betLimitsCache.getEffectiveBetLimits.mockResolvedValue(null);
    dbContext.merchantGameRepository.get.mockResolvedValue(null);
    dbContext.gameRepository.get.mockResolvedValue({
      minBet: 0.01,
      maxBet: 10000,
      betLimits: undefined,
    });

    const result = await query.execute(DEFAULT_INPUT);

    expect(result).toEqual({
      minBet: 0.01,
      maxBet: 10000,
      betLimits: undefined,
    });
    expect(betLimitsCache.setEffectiveBetLimits).toHaveBeenCalled();
  });

  it('returns null when no config found anywhere', async () => {
    betLimitsCache.getEffectiveBetLimits.mockResolvedValue(null);
    dbContext.merchantGameRepository.get.mockResolvedValue(null);
    dbContext.gameRepository.get.mockResolvedValue(null);

    const result = await query.execute(DEFAULT_INPUT);

    expect(result).toBeNull();
    expect(betLimitsCache.setEffectiveBetLimits).not.toHaveBeenCalled();
  });
});
