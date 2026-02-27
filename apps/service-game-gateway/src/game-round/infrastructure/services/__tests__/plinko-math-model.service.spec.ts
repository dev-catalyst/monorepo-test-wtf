import { BusinessLogicException } from '@wtfstudios/common';

import { PlinkoMathModelService } from '../plinko-math-model.service';

describe('PlinkoMathModelService', () => {
  let service: PlinkoMathModelService;

  beforeEach(() => {
    service = new PlinkoMathModelService();
  });

  describe('getEventType', () => {
    it('should return PLINKO_DROP', () => {
      expect(service.getEventType()).toBe('PLINKO_DROP');
    });
  });

  describe('hash validation', () => {
    it('should pass integrity check with correct data', () => {
      expect(() => service.validate()).not.toThrow();
    });

    it('should fail integrity check if tables are tampered with', () => {
      const freshService = new PlinkoMathModelService();
      const internal = freshService as any;
      internal.modelData = JSON.parse(JSON.stringify(internal.modelData));
      internal.modelData.riskLevelTables.MEDIUM[0].probability = 0.999;

      expect(() => freshService.validate()).toThrow(
        'Math model integrity check failed',
      );
    });

    it('should freeze modelData after successful validation', () => {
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
        expect(sum).toBeCloseTo(1.0, 6);
      }
    });

    it('should have 17 slots (16-row Galton board) for each risk level', () => {
      const modelData = (service as any).modelData;

      for (const level of ['LOW', 'MEDIUM', 'HIGH']) {
        expect(modelData.riskLevelTables[level]).toHaveLength(17);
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

    it('should have symmetric probabilities (binomial distribution)', () => {
      const modelData = (service as any).modelData;

      for (const level of ['LOW', 'MEDIUM', 'HIGH']) {
        const table = modelData.riskLevelTables[level];
        for (let i = 0; i < 8; i++) {
          expect(table[i].probability).toBeCloseTo(
            table[16 - i].probability,
            10,
          );
        }
      }
    });

    it('should have symmetric multipliers', () => {
      const modelData = (service as any).modelData;

      for (const level of ['LOW', 'MEDIUM', 'HIGH']) {
        const table = modelData.riskLevelTables[level];
        for (let i = 0; i < 8; i++) {
          expect(table[i].multiplier).toBe(table[16 - i].multiplier);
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
      const a = service.play([0.42], { risk_level: 'HIGH' });
      const b = service.play([0.42], { risk_level: 'HIGH' });

      expect(a.outcome).toBe(b.outcome);
      expect(a.multiplier).toBe(b.multiplier);
      expect(a.result).toBe(b.result);
    });

    it('should produce outcomes within defined multiplier ranges', () => {
      const results = Array.from({ length: 100 }, (_, i) =>
        service.play([i / 100], { risk_level: 'HIGH' }),
      );

      for (const result of results) {
        expect(result.multiplier).toBeGreaterThanOrEqual(0);
        expect(result.multiplier).toBeLessThanOrEqual(400);
      }
    });

    it('should map edge random values to extreme slots', () => {
      const leftEdge = service.play([0.0001], { risk_level: 'HIGH' });
      const rightEdge = service.play([0.9999], { risk_level: 'HIGH' });

      // Extreme left → high multiplier slot
      expect(leftEdge.multiplier).toBeGreaterThan(10);
      // Extreme right → high multiplier slot
      expect(rightEdge.multiplier).toBeGreaterThan(10);
    });

    it('should map center random values to center slots', () => {
      const center = service.play([0.5], { risk_level: 'HIGH' });

      // Center of distribution → low/zero multiplier
      expect(center.multiplier).toBeLessThanOrEqual(1);
    });
  });
});
