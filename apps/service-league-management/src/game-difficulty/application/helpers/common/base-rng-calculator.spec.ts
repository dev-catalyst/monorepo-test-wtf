import { BaseRNGCalculator, RNGCalculationConfig } from './base-rng-calculator';

describe('BaseRNGCalculator', () => {
  const profiles = [
    { name: 'TIER1', payout: 3.0, probability: 0.1, hasJackpot: true },
    { name: 'TIER2', payout: 2.0, probability: 0.2, hasJackpot: false },
    { name: 'TIER3', payout: 1.5, probability: 0.3, hasJackpot: false },
  ];

  const config: RNGCalculationConfig<string, { label: string }> = {
    rngProfiles: profiles,
    randomNumberCount: 2,
    tierToDifficulty: (tier, args) => `${args.label}-tier${tier}`,
    maxTier: 5,
  };

  let calculator: BaseRNGCalculator<string, { label: string }>;

  beforeEach(() => {
    calculator = new BaseRNGCalculator(config);
  });

  describe('calculate', () => {
    it('should throw if not enough random numbers', () => {
      expect(() => calculator.calculate([0.5], { label: 'test' })).toThrow(
        'Expected at least 2 random numbers, got 1',
      );
    });

    it('should map tier 1 for random < first profile probability', () => {
      const result = calculator.calculate([0.05, 0.5], { label: 'game' });
      expect(result).toBe('game-tier1');
    });

    it('should map tier 2 for random in second profile range', () => {
      const result = calculator.calculate([0.15, 0.5], { label: 'game' });
      expect(result).toBe('game-tier2');
    });

    it('should map tier 3 for random in third profile range', () => {
      const result = calculator.calculate([0.35, 0.5], { label: 'game' });
      expect(result).toBe('game-tier3');
    });

    it('should return maxTier when random exceeds all profiles', () => {
      const result = calculator.calculate([0.99, 0.5], { label: 'game' });
      expect(result).toBe('game-tier5');
    });

    it('should return profiles.length + 1 when no maxTier set', () => {
      const noMaxConfig: RNGCalculationConfig<number, void> = {
        rngProfiles: profiles,
        randomNumberCount: 1,
        tierToDifficulty: (tier) => tier,
      };
      const calc = new BaseRNGCalculator(noMaxConfig);
      const result = calc.calculate([0.99], undefined as any);
      expect(result).toBe(4); // 3 profiles + 1
    });
  });

  describe('calculateTierWithOffset', () => {
    it('should return base tier when within defined profiles', () => {
      const tier = calculator['calculateTierWithOffset']([0.05, 0.5], 5);
      expect(tier).toBe(1);
    });

    it('should apply offset using second random number for tiers beyond profiles', () => {
      // random[0] = 0.99 -> beyond all profiles -> maxTier = 5
      // Since maxTier > profiles.length, offset is applied:
      // offset = Math.floor(0.5 * 5) = 2
      // result = profiles.length + 1 + offset = 3 + 1 + 2 = 6
      const tier = calculator['calculateTierWithOffset']([0.99, 0.5], 5);
      expect(tier).toBe(6);
    });

    it('should return profiles.length + 1 when offset random is 0', () => {
      const tier = calculator['calculateTierWithOffset']([0.99, 0.0], 5);
      expect(tier).toBe(4); // 3 + 1 + 0
    });
  });

  describe('static helpers', () => {
    it('hasNoPodiumFinishes should return true when all zeros', () => {
      expect(BaseRNGCalculator.hasNoPodiumFinishes(0, 0, 0)).toBe(true);
    });

    it('hasNoPodiumFinishes should return false when any non-zero', () => {
      expect(BaseRNGCalculator.hasNoPodiumFinishes(1, 0, 0)).toBe(false);
      expect(BaseRNGCalculator.hasNoPodiumFinishes(0, 1, 0)).toBe(false);
      expect(BaseRNGCalculator.hasNoPodiumFinishes(0, 0, 1)).toBe(false);
    });

    it('isNewPlayer should return true for 0 games', () => {
      expect(BaseRNGCalculator.isNewPlayer(0)).toBe(true);
    });

    it('isNewPlayer should return false for non-zero games', () => {
      expect(BaseRNGCalculator.isNewPlayer(5)).toBe(false);
    });
  });
});
