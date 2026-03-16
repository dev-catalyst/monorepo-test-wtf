import { MerchantGame } from '../../domain/entities/merchant-game.entity';
import { MerchantGameMapper } from './merchant-game.mapper';

describe('MerchantGameMapper', () => {
  describe('toDto', () => {
    it('maps a Prisma entity to domain entity', () => {
      const entity = {
        id: 'config-1',
        merchant_id: 'merchant-1',
        game_id: 'game-1',
        min_bet: 0.5,
        max_bet: 500,
        bet_limits: { LOW: { min: 1, max: 100 }, MEDIUM: { min: 1, max: 50 } },
        is_enabled: true,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = MerchantGameMapper.toDto(entity as any);

      expect(result).toBeInstanceOf(MerchantGame);
      expect(result.merchantId).toBe('merchant-1');
      expect(result.gameId).toBe('game-1');
      expect(result.minBet).toBe(0.5);
      expect(result.maxBet).toBe(500);
      expect(result.betLimits).toEqual({
        LOW: { min: 1, max: 100 },
        MEDIUM: { min: 1, max: 50 },
      });
      expect(result.isEnabled).toBe(true);
    });

    it('maps null bet_limits to undefined', () => {
      const entity = {
        id: 'config-1',
        merchant_id: 'merchant-1',
        game_id: 'game-1',
        min_bet: 1,
        max_bet: 1000,
        bet_limits: null,
        is_enabled: false,
        created_at: new Date(),
        updated_at: new Date(),
      };

      const result = MerchantGameMapper.toDto(entity as any);

      expect(result.betLimits).toBeUndefined();
    });
  });

  describe('toWhere', () => {
    it('returns correct where clause', () => {
      const where = MerchantGameMapper.toWhere('merchant-1', 'game-1');

      expect(where).toEqual({
        merchant_id: 'merchant-1',
        game_id: 'game-1',
      });
    });
  });

  describe('toPersistence', () => {
    it('maps domain entity to persistence format', () => {
      const config = new MerchantGame({
        merchantId: 'merchant-1',
        gameId: 'game-1',
        minBet: 5,
        maxBet: 500,
        betLimits: { HIGH: { min: 5, max: 200 } },
        isEnabled: true,
      });

      const result = MerchantGameMapper.toPersistence(config);

      expect(result).toEqual({
        merchant_id: 'merchant-1',
        game_id: 'game-1',
        min_bet: 5,
        max_bet: 500,
        bet_limits: { HIGH: { min: 5, max: 200 } },
        is_enabled: true,
      });
    });
  });
});
