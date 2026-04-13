import { BusinessLogicException } from '@wtfstudios/common';
import { GameEventType } from '@wtfstudios/game-client';

import { RoyalFlushMathModelService } from '../royal-flush-math-model.service';

describe('RoyalFlushMathModelService', () => {
  let service: RoyalFlushMathModelService;

  beforeEach(() => {
    service = new RoyalFlushMathModelService();
  });

  describe('getEventType', () => {
    it(`should return ${GameEventType.FLUSH_EVENT}`, () => {
      expect(service.getEventType()).toBe(GameEventType.FLUSH_EVENT);
    });
  });

  describe('hash validation', () => {
    it('should pass integrity check with correct data', () => {
      expect(() => service.validate()).not.toThrow();
    });

    it('should fail integrity check if tables are tampered with', () => {
      // Use a fresh instance with a deep-cloned modelData to avoid frozen state from other tests
      const freshService = new RoyalFlushMathModelService();
      const internal = freshService as any;
      internal.modelData = JSON.parse(JSON.stringify(internal.modelData));
      internal.modelData.riskLevelTables.MEDIUM[0].probability = 0.999;

      expect(() => freshService.validate()).toThrow(
        'Math model integrity check failed',
      );
    });

    it('should freeze modelData after successful validation to prevent post-validation tampering', () => {
      service.validate();

      const modelData = (service as any).modelData;
      expect(Object.isFrozen(modelData)).toBe(true);
      expect(Object.isFrozen(modelData.riskLevelTables)).toBe(true);
      expect(Object.isFrozen(modelData.riskLevelTables.MEDIUM)).toBe(true);
      expect(Object.isFrozen(modelData.riskLevelTables.MEDIUM[0])).toBe(true);
    });

    it('should have a valid SHA256 hash format', () => {
      const modelData = (service as any).modelData;
      expect(modelData.hash).toMatch(/^[a-f0-9]{64}$/);
    });
  });

  describe('probability tables', () => {
    it('should have probabilities summing to ~1.0 for each risk level', () => {
      const modelData = (service as any).modelData;

      for (const level of ['LOW', 'MEDIUM', 'HIGH']) {
        const table = modelData.riskLevelTables[level];
        const sum = table.reduce(
          (acc: number, entry: any) => acc + entry.probability,
          0,
        );
        expect(sum).toBeCloseTo(1.0, 2);
      }
    });

    it('should have non-negative multipliers for all entries', () => {
      const modelData = (service as any).modelData;

      for (const level of ['LOW', 'MEDIUM', 'HIGH']) {
        const table = modelData.riskLevelTables[level];
        for (const entry of table) {
          expect(entry.multiplier).toBeGreaterThanOrEqual(0);
        }
      }
    });
  });

  describe('play', () => {
    it('should return a valid result with default MEDIUM risk level', () => {
      const result = service.play([0.5]);

      expect(result).toHaveProperty('outcome');
      expect(result).toHaveProperty('result');
      expect(result).toHaveProperty('multiplier');
      expect(typeof result.outcome).toBe('string');
      expect(typeof result.result).toBe('number');
      expect(typeof result.multiplier).toBe('number');
      expect(result.multiplier).toBeGreaterThanOrEqual(0);
    });

    it('should accept risk_level via data parameter', () => {
      for (const level of ['LOW', 'MEDIUM', 'HIGH']) {
        const result = service.play([0.5], {
          risk_level: level,
        });

        expect(result).toHaveProperty('outcome');
        expect(result.multiplier).toBeGreaterThanOrEqual(0);
      }
    });

    it('should throw BusinessLogicException for invalid risk level', () => {
      expect(() =>
        service.play([0.5], {
          risk_level: 'extreme',
        }),
      ).toThrow(BusinessLogicException);
    });

    it('should be deterministic with the same random number', () => {
      const a = service.play([0.42], {
        risk_level: 'HIGH',
      });
      const b = service.play([0.42], {
        risk_level: 'HIGH',
      });
      expect(a.outcome).toBe(b.outcome);
      expect(a.multiplier).toBe(b.multiplier);
      expect(a.result).toBe(b.result);
    });

    it('should produce outcomes within the defined multiplier range', () => {
      const results = Array.from({ length: 100 }, (_, i) =>
        service.play([i / 100], {
          risk_level: 'HIGH',
        }),
      );

      for (const result of results) {
        expect(result.multiplier).toBeGreaterThanOrEqual(0);
        expect(result.multiplier).toBeLessThanOrEqual(250);
      }
    });
  });
});
