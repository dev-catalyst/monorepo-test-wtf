import {
  type STGOutcomeResult,
  STG_PROBABILITY_TABLE,
  computeSTGOutcome,
} from './stg-math-model';
import { STGDifficulty } from './types';

describe('STG Math Model', () => {
  describe('STG_PROBABILITY_TABLE', () => {
    it('should have exactly 16 outcome entries', () => {
      expect(STG_PROBABILITY_TABLE).toHaveLength(16);
    });

    it('should have probabilities that sum to approximately 1', () => {
      const totalProbability = STG_PROBABILITY_TABLE.reduce(
        (sum, entry) => sum + entry.probability,
        0,
      );
      expect(totalProbability).toBeCloseTo(1, 6);
    });

    it('should have all positive probabilities', () => {
      for (const entry of STG_PROBABILITY_TABLE) {
        expect(entry.probability).toBeGreaterThan(0);
      }
    });

    it('should have multipliers in descending order', () => {
      for (let i = 1; i < STG_PROBABILITY_TABLE.length; i++) {
        expect(STG_PROBABILITY_TABLE[i].multiplier).toBeLessThanOrEqual(
          STG_PROBABILITY_TABLE[i - 1].multiplier,
        );
      }
    });

    it('should achieve approximately 94% RTP', () => {
      const rtp = STG_PROBABILITY_TABLE.reduce(
        (sum, entry) => sum + entry.multiplier * entry.probability,
        0,
      );
      expect(rtp).toBeCloseTo(0.94, 2);
    });

    it('should have non-negative multipliers', () => {
      for (const entry of STG_PROBABILITY_TABLE) {
        expect(entry.multiplier).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('computeSTGOutcome', () => {
    it('should return highest multiplier for random number near 0', () => {
      const result = computeSTGOutcome(0.0001);
      expect(result.outcome).toBe('100%');
      expect(result.multiplier).toBe(5);
    });

    it('should return 0x multiplier for random number near 1', () => {
      const result = computeSTGOutcome(0.9999);
      expect(result.outcome).toBe('85% OR Below');
      expect(result.multiplier).toBe(0);
    });

    it('should return first entry for randomNumber = 0', () => {
      const result = computeSTGOutcome(0);
      expect(result.outcome).toBe('100%');
      expect(result.multiplier).toBe(5);
    });

    it('should return a valid outcome for all probability bands', () => {
      // Sample from each band by computing cumulative boundaries
      let cumulative = 0;
      for (const entry of STG_PROBABILITY_TABLE) {
        // Pick a value in the middle of this band
        const midpoint = cumulative + entry.probability / 2;
        const result = computeSTGOutcome(midpoint);

        expect(result.outcome).toBe(entry.outcome);
        expect(result.multiplier).toBe(entry.multiplier);

        cumulative += entry.probability;
      }
    });

    it('should handle floating-point edge case via fallback (random >= cumulative sum)', () => {
      // Force the fallback by using 1 - Number.EPSILON (very close to 1)
      const result = computeSTGOutcome(1 - Number.EPSILON);
      expect(result.outcome).toBe('85% OR Below');
      expect(result.multiplier).toBe(0);
    });

    describe('difficulty mapping', () => {
      it('should map high multiplier outcomes (100%-98%) to EASY', () => {
        // First 3 entries: indices 0-2
        let cumulative = 0;
        for (let i = 0; i < 3; i++) {
          const midpoint =
            cumulative + STG_PROBABILITY_TABLE[i].probability / 2;
          const result = computeSTGOutcome(midpoint);
          expect(result.difficulty.level).toBe(STGDifficulty.EASY);
          expect(result.difficulty.shakeIntensity).toBe(0);
          cumulative += STG_PROBABILITY_TABLE[i].probability;
        }
      });

      it('should map mid-high multiplier outcomes (97%-95%) to NORMAL', () => {
        let cumulative = 0;
        for (let i = 0; i < 3; i++) {
          cumulative += STG_PROBABILITY_TABLE[i].probability;
        }
        for (let i = 3; i < 6; i++) {
          const midpoint =
            cumulative + STG_PROBABILITY_TABLE[i].probability / 2;
          const result = computeSTGOutcome(midpoint);
          expect(result.difficulty.level).toBe(STGDifficulty.NORMAL);
          cumulative += STG_PROBABILITY_TABLE[i].probability;
        }
      });

      it('should map mid multiplier outcomes (94%-92%) to HARD', () => {
        let cumulative = 0;
        for (let i = 0; i < 6; i++) {
          cumulative += STG_PROBABILITY_TABLE[i].probability;
        }
        for (let i = 6; i < 9; i++) {
          const midpoint =
            cumulative + STG_PROBABILITY_TABLE[i].probability / 2;
          const result = computeSTGOutcome(midpoint);
          expect(result.difficulty.level).toBe(STGDifficulty.HARD);
          cumulative += STG_PROBABILITY_TABLE[i].probability;
        }
      });

      it('should map low multiplier outcomes (91%-89%) to BRUTAL', () => {
        let cumulative = 0;
        for (let i = 0; i < 9; i++) {
          cumulative += STG_PROBABILITY_TABLE[i].probability;
        }
        for (let i = 9; i < 12; i++) {
          const midpoint =
            cumulative + STG_PROBABILITY_TABLE[i].probability / 2;
          const result = computeSTGOutcome(midpoint);
          expect(result.difficulty.level).toBe(STGDifficulty.BRUTAL);
          cumulative += STG_PROBABILITY_TABLE[i].probability;
        }
      });

      it('should map loss outcomes (88%-85% OR Below) to NIGHTMARE', () => {
        let cumulative = 0;
        for (let i = 0; i < 12; i++) {
          cumulative += STG_PROBABILITY_TABLE[i].probability;
        }
        for (let i = 12; i < 16; i++) {
          const midpoint =
            cumulative + STG_PROBABILITY_TABLE[i].probability / 2;
          const result = computeSTGOutcome(midpoint);
          expect(result.difficulty.level).toBe(STGDifficulty.NIGHTMARE);
          cumulative += STG_PROBABILITY_TABLE[i].probability;
        }
      });
    });

    it('should always return a result with all required fields', () => {
      const testValues = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99];
      for (const val of testValues) {
        const result: STGOutcomeResult = computeSTGOutcome(val);
        expect(result.outcome).toBeDefined();
        expect(typeof result.outcome).toBe('string');
        expect(typeof result.multiplier).toBe('number');
        expect(result.difficulty).toBeDefined();
        expect(result.difficulty.level).toBeDefined();
        expect(result.difficulty.shakeIntensity).toBeDefined();
      }
    });

    it('should return consistent results for the same input', () => {
      const result1 = computeSTGOutcome(0.42);
      const result2 = computeSTGOutcome(0.42);
      expect(result1).toEqual(result2);
    });
  });
});
