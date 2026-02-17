import {
  type ProbabilityEntry,
  secureRandom,
  selectOutcome,
} from '../secure-rng';

describe('secure-rng', () => {
  describe('secureRandom', () => {
    it('should return a value in the range [0, 1)', () => {
      for (let i = 0; i < 1000; i++) {
        const value = secureRandom();
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(1);
      }
    });

    it('should return a number', () => {
      const value = secureRandom();
      expect(typeof value).toBe('number');
      expect(Number.isFinite(value)).toBe(true);
    });

    it('should produce varying values across calls', () => {
      const values = new Set(Array.from({ length: 100 }, () => secureRandom()));
      // With 100 calls, we should get many distinct values
      expect(values.size).toBeGreaterThan(90);
    });
  });

  describe('selectOutcome', () => {
    const table: ProbabilityEntry[] = [
      { outcome: 'A', multiplier: 10, probability: 0.2 },
      { outcome: 'B', multiplier: 5, probability: 0.3 },
      { outcome: 'C', multiplier: 0, probability: 0.5 },
    ];
    const cumProbs = [0.2, 0.5, 1.0];

    it('should select the first entry when rng < first cumulative probability', () => {
      expect(selectOutcome(0.0, table, cumProbs)).toEqual({
        entry: table[0],
        index: 0,
      });
      expect(selectOutcome(0.1, table, cumProbs)).toEqual({
        entry: table[0],
        index: 0,
      });
      expect(selectOutcome(0.19999, table, cumProbs)).toEqual({
        entry: table[0],
        index: 0,
      });
    });

    it('should select the second entry when rng falls in the second range', () => {
      expect(selectOutcome(0.2, table, cumProbs)).toEqual({
        entry: table[1],
        index: 1,
      });
      expect(selectOutcome(0.35, table, cumProbs)).toEqual({
        entry: table[1],
        index: 1,
      });
      expect(selectOutcome(0.49999, table, cumProbs)).toEqual({
        entry: table[1],
        index: 1,
      });
    });

    it('should select the third entry when rng falls in the third range', () => {
      expect(selectOutcome(0.5, table, cumProbs)).toEqual({
        entry: table[2],
        index: 2,
      });
      expect(selectOutcome(0.75, table, cumProbs)).toEqual({
        entry: table[2],
        index: 2,
      });
      expect(selectOutcome(0.99999, table, cumProbs)).toEqual({
        entry: table[2],
        index: 2,
      });
    });

    it('should return the last entry as fallback when rng >= all cumulative probabilities', () => {
      const result = selectOutcome(1.0, table, cumProbs);
      expect(result).toEqual({ entry: table[2], index: 2 });
    });

    it('should handle boundary value rng = 0', () => {
      const result = selectOutcome(0, table, cumProbs);
      expect(result).toEqual({ entry: table[0], index: 0 });
    });

    it('should handle exact boundary between entries', () => {
      // rng = 0.2 is NOT < 0.2, so it falls to the next entry
      expect(selectOutcome(0.2, table, cumProbs)).toEqual({
        entry: table[1],
        index: 1,
      });
      // rng = 0.5 is NOT < 0.5, so it falls to the next entry
      expect(selectOutcome(0.5, table, cumProbs)).toEqual({
        entry: table[2],
        index: 2,
      });
    });

    it('should handle a single-entry table', () => {
      const singleTable: ProbabilityEntry[] = [
        { outcome: 'Only', multiplier: 1, probability: 1.0 },
      ];
      const singleCumProbs = [1.0];

      expect(selectOutcome(0, singleTable, singleCumProbs)).toEqual({
        entry: singleTable[0],
        index: 0,
      });
      expect(selectOutcome(0.5, singleTable, singleCumProbs)).toEqual({
        entry: singleTable[0],
        index: 0,
      });
      expect(selectOutcome(0.99999, singleTable, singleCumProbs)).toEqual({
        entry: singleTable[0],
        index: 0,
      });
    });

    it('should throw when table is empty', () => {
      expect(() => selectOutcome(0.5, [], [])).toThrow(
        'Cannot select outcome: probability table and cumulative probabilities must be non-empty',
      );
    });

    it('should throw when cumulativeProbabilities is empty', () => {
      expect(() => selectOutcome(0.5, table, [])).toThrow(
        'Cannot select outcome: probability table and cumulative probabilities must be non-empty',
      );
    });
  });
});
