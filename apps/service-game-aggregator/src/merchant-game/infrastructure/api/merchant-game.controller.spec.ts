import { MerchantGameController } from './merchant-game.controller';

describe('MerchantGameController', () => {
  let controller: MerchantGameController;
  let getConfigQuery: any;
  let updateBetLimitsCommand: any;

  beforeEach(() => {
    getConfigQuery = {
      execute: jest.fn(),
    };

    updateBetLimitsCommand = {
      execute: jest.fn(),
    };

    controller = new MerchantGameController(
      getConfigQuery,
      updateBetLimitsCommand,
    );
  });

  describe('getOne', () => {
    it('delegates to get config query', async () => {
      const config = { merchantId: 'merchant-1', gameId: 'game-1' };
      getConfigQuery.execute.mockResolvedValue(config);

      const result = await controller.getOne('merchant-1', 'game-1');

      expect(result).toBe(config);
      expect(getConfigQuery.execute).toHaveBeenCalledWith({
        merchantId: 'merchant-1',
        gameId: 'game-1',
      });
    });

    it('returns null when config not found', async () => {
      getConfigQuery.execute.mockResolvedValue(null);

      const result = await controller.getOne('merchant-1', 'game-1');

      expect(result).toBeNull();
    });
  });

  describe('updateBetLimits', () => {
    it('delegates to update command with merged params', async () => {
      const config = {
        merchantId: 'merchant-1',
        gameId: 'game-1',
        minBet: 5,
        maxBet: 500,
      };
      updateBetLimitsCommand.execute.mockResolvedValue(config);

      const body = {
        minBet: 5,
        maxBet: 500,
        betLimits: undefined,
        isEnabled: true,
      };
      const result = await controller.updateBetLimits(
        'merchant-1',
        'game-1',
        body,
      );

      expect(result).toBe(config);
      expect(updateBetLimitsCommand.execute).toHaveBeenCalledWith({
        merchantId: 'merchant-1',
        gameId: 'game-1',
        ...body,
      });
    });
  });
});
