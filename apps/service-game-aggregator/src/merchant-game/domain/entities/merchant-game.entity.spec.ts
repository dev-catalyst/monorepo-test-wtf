import { MerchantGame } from './merchant-game.entity';

describe('MerchantGame', () => {
  const baseProps = {
    merchantId: 'merchant-1',
    gameId: 'game-1',
    minBet: 1,
    maxBet: 1000,
    betLimits: undefined,
    isEnabled: true,
  };

  it('creates entity with all properties', () => {
    const entity = new MerchantGame(baseProps);

    expect(entity.merchantId).toBe('merchant-1');
    expect(entity.gameId).toBe('game-1');
    expect(entity.minBet).toBe(1);
    expect(entity.maxBet).toBe(1000);
    expect(entity.isEnabled).toBe(true);
  });

  it('creates entity with betLimits', () => {
    const entity = new MerchantGame({
      ...baseProps,
      betLimits: { LOW: { min: 1, max: 500 }, MEDIUM: { min: 1, max: 300 } },
    });

    expect(entity.betLimits).toEqual({
      LOW: { min: 1, max: 500 },
      MEDIUM: { min: 1, max: 300 },
    });
  });

  it('defaults isEnabled to undefined when not provided', () => {
    const entity = new MerchantGame({
      merchantId: 'merchant-1',
      gameId: 'game-1',
      minBet: 1,
      maxBet: 1000,
    } as MerchantGame);

    expect(entity.isEnabled).toBeUndefined();
  });
});
