import { UpdateMerchantGameBetLimitsCommand } from './update-merchant-game-bet-limits.command';

describe('UpdateMerchantGameBetLimitsCommand', () => {
  let command: UpdateMerchantGameBetLimitsCommand;
  let dbContext: any;
  let eventDispatcher: any;
  let betLimitsCache: any;

  const DEFAULT_INPUT = {
    merchantId: 'merchant-1',
    gameId: 'game-1',
    minBet: 1,
    maxBet: 1000,
    betLimits: undefined,
    isEnabled: true,
  };

  beforeEach(() => {
    dbContext = {
      merchantGameRepository: {
        upsert: jest.fn(),
        get: jest.fn(),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    eventDispatcher = {
      register: jest.fn(),
      dispatchEvents: jest.fn(),
    };

    betLimitsCache = {
      invalidateEffectiveBetLimits: jest.fn(),
    };

    command = new UpdateMerchantGameBetLimitsCommand(betLimitsCache);
    (command as any)._dbContext = dbContext;
    (command as any)._eventDispatcher = eventDispatcher;
  });

  it('upserts config and returns the result', async () => {
    const config = {
      merchantId: 'merchant-1',
      gameId: 'game-1',
      minBet: 1,
      maxBet: 1000,
    };
    dbContext.merchantGameRepository.upsert.mockResolvedValue(config);
    dbContext.merchantGameRepository.get.mockResolvedValue(config);

    const result = await command.execute(DEFAULT_INPUT);

    expect(result).toBe(config);
    expect(dbContext.merchantGameRepository.upsert).toHaveBeenCalledWith({
      merchantId: 'merchant-1',
      gameId: 'game-1',
      minBet: 1,
      maxBet: 1000,
      betLimits: undefined,
      isEnabled: true,
    });
  });

  it('invalidates cache after update', async () => {
    const config = { merchantId: 'merchant-1', gameId: 'game-1' };
    dbContext.merchantGameRepository.upsert.mockResolvedValue(config);
    dbContext.merchantGameRepository.get.mockResolvedValue(config);

    await command.execute(DEFAULT_INPUT);

    expect(betLimitsCache.invalidateEffectiveBetLimits).toHaveBeenCalledWith({
      gameId: 'game-1',
      merchantId: 'merchant-1',
    });
  });

  it('throws if config not found after upsert', async () => {
    dbContext.merchantGameRepository.upsert.mockResolvedValue(null);
    dbContext.merchantGameRepository.get.mockResolvedValue(null);

    await expect(command.execute(DEFAULT_INPUT)).rejects.toThrow(
      'MerchantGame not found after update',
    );
  });
});
