import { RiskLevel } from '@wtfstudios/common';
import { GameEventType } from '@wtfstudios/game-client';

import { LadyboyMathModelService } from '../ladyboy-math-model.service';

describe('LadyboyMathModelService', () => {
  let model: LadyboyMathModelService;

  beforeAll(() => {
    model = new LadyboyMathModelService();
  });

  it(`should return ${GameEventType.LADYBOY_PLAY} as event type`, () => {
    expect(model.getEventType()).toBe(GameEventType.LADYBOY_PLAY);
  });

  it('should have isMultiStep = true', () => {
    expect(model.isMultiStep).toBe(true);
  });

  it('should require 1 random number', () => {
    expect(model.randomNumberCount).toBe(1);
  });

  it('should pass integrity validation', () => {
    expect(() => model.validate()).not.toThrow();
  });

  it('should return a valid result for medium risk', () => {
    const result = model.play([0.5], { risk_level: RiskLevel.MEDIUM });
    expect(result).toHaveProperty('outcome');
    expect(result).toHaveProperty('result');
    expect(result).toHaveProperty('multiplier');
    expect(typeof result.multiplier).toBe('number');
    expect(result.multiplier).toBeGreaterThan(0);
  });

  it('should return different outcomes for different random numbers', () => {
    const result1 = model.play([0.01], { risk_level: RiskLevel.MEDIUM });
    const result2 = model.play([0.99], { risk_level: RiskLevel.MEDIUM });
    expect(result1.outcome).not.toBe(result2.outcome);
  });

  it('should return multipliers for all risk levels', () => {
    const multipliers = model.getMultipliersByRiskLevel();
    expect(multipliers).toHaveProperty(RiskLevel.LOW);
    expect(multipliers).toHaveProperty(RiskLevel.MEDIUM);
    expect(multipliers).toHaveProperty(RiskLevel.HIGH);
    expect(multipliers[RiskLevel.LOW].length).toBeGreaterThan(0);
    expect(multipliers[RiskLevel.MEDIUM].length).toBeGreaterThan(0);
    expect(multipliers[RiskLevel.HIGH].length).toBeGreaterThan(0);
  });

  it('should have Door outcomes ordered from highest to lowest multiplier', () => {
    const multipliers = model.getMultipliersByRiskLevel();
    for (const level of ['LOW', 'MEDIUM', 'HIGH']) {
      const mults = multipliers[level];
      for (let i = 1; i < mults.length; i++) {
        expect(mults[i]).toBeLessThanOrEqual(mults[i - 1]);
      }
    }
  });
});
