import { BusinessLogicException } from '@wtfstudios/common';

import { STGDifficulty } from '../helpers/stg/types';
import { StgDifficultyService } from './stg-difficulty.service';

describe('StgDifficultyService', () => {
  let service: StgDifficultyService;

  beforeEach(() => {
    service = new StgDifficultyService();
  });

  it('should return an outcome with difficulty, multiplier, and outcome name', () => {
    const result = service.calculateDifficulty(0.5);

    expect(result).toBeDefined();
    expect(result.difficulty).toBeDefined();
    expect(result.difficulty.level).toBeDefined();
    expect(result.difficulty.shakeIntensity).toBeDefined();
    expect(result.outcome).toBeDefined();
    expect(typeof result.multiplier).toBe('number');
  });

  it('should return highest multiplier for very low random numbers', () => {
    const result = service.calculateDifficulty(0.0001);

    expect(result.outcome).toBe('100%');
    expect(result.multiplier).toBe(5);
  });

  it('should return 0x multiplier for high random numbers (loss)', () => {
    const result = service.calculateDifficulty(0.99);

    expect(result.outcome).toBe('85% OR Below');
    expect(result.multiplier).toBe(0);
  });

  it('should throw BusinessLogicException for random number >= 1', () => {
    expect(() => service.calculateDifficulty(1)).toThrow(
      BusinessLogicException,
    );
  });

  it('should throw BusinessLogicException for negative random number', () => {
    expect(() => service.calculateDifficulty(-0.1)).toThrow(
      BusinessLogicException,
    );
  });

  it('should accept random number exactly at 0', () => {
    const result = service.calculateDifficulty(0);

    expect(result.outcome).toBe('100%');
    expect(result.multiplier).toBe(5);
    expect(result.difficulty.level).toBe(STGDifficulty.EASY);
  });

  it('should return a mid-range outcome for 0.5', () => {
    const result = service.calculateDifficulty(0.5);

    // 0.5 falls in the BRUTAL difficulty range
    expect(result.multiplier).toBeGreaterThanOrEqual(0);
    expect(result.multiplier).toBeLessThanOrEqual(5);
    expect(result.difficulty.level).toBeGreaterThanOrEqual(STGDifficulty.EASY);
    expect(result.difficulty.level).toBeLessThanOrEqual(
      STGDifficulty.NIGHTMARE,
    );
  });

  it('should throw for very large negative number', () => {
    expect(() => service.calculateDifficulty(-100)).toThrow(
      BusinessLogicException,
    );
  });
});
