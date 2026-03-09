import { GetMerchantGameConfigQuery } from './get-merchant-game-config.query';

describe('GetMerchantGameConfigQuery', () => {
  let query: GetMerchantGameConfigQuery;
  let dbContext: any;

  beforeEach(() => {
    dbContext = {
      merchantGameRepository: {
        get: jest.fn(),
      },
    };

    query = new GetMerchantGameConfigQuery();
    (query as any)._dbContext = dbContext;
  });

  it('returns merchant game config when found', async () => {
    const config = {
      merchantId: 'merchant-1',
      gameId: 'game-1',
      minBet: 1,
      maxBet: 1000,
    };
    dbContext.merchantGameRepository.get.mockResolvedValue(config);

    const result = await query.execute({
      merchantId: 'merchant-1',
      gameId: 'game-1',
    });

    expect(result).toBe(config);
    expect(dbContext.merchantGameRepository.get).toHaveBeenCalledWith(
      'merchant-1',
      'game-1',
    );
  });

  it('returns null when not found', async () => {
    dbContext.merchantGameRepository.get.mockResolvedValue(null);

    const result = await query.execute({
      merchantId: 'merchant-1',
      gameId: 'game-1',
    });

    expect(result).toBeNull();
  });
});
