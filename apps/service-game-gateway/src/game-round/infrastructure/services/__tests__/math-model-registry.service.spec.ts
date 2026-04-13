import { BusinessLogicException } from '@wtfstudios/common';
import { GameEventType } from '@wtfstudios/game-client';

import type { IMathModel } from '../../../application/boundaries/math-model.interface';
import { MathModelRegistryService } from '../math-model-registry.service';

describe('MathModelRegistryService', () => {
  let registry: MathModelRegistryService;
  let mockPlinkoModel: jest.Mocked<IMathModel>;
  let mockRoyalFlushModel: jest.Mocked<IMathModel>;

  beforeEach(() => {
    mockPlinkoModel = {
      randomNumberCount: 1,
      isMultiStep: false,
      getEventType: jest.fn().mockReturnValue(GameEventType.PLINKO_DROP),
      play: jest.fn().mockReturnValue({
        outcome: 'Slot 7',
        result: 7,
        multiplier: 0.5,
      }),
      getMultipliersByRiskLevel: jest.fn().mockReturnValue({
        LOW: [1.0, 1.2, 1.5],
        MEDIUM: [0.5, 1.5, 3.0],
        HIGH: [0.2, 2.0, 10.0],
      }),
    };

    mockRoyalFlushModel = {
      randomNumberCount: 1,
      isMultiStep: false,
      getEventType: jest.fn().mockReturnValue(GameEventType.FLUSH_EVENT),
      play: jest.fn().mockReturnValue({
        outcome: 'Win 7',
        result: 9,
        multiplier: 5,
      }),
      getMultipliersByRiskLevel: jest.fn().mockReturnValue({
        LOW: [0.25, 0.5, 1, 2, 5, 10, 25, 50],
        MEDIUM: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100],
        HIGH: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250],
      }),
    };

    registry = new MathModelRegistryService([
      mockPlinkoModel,
      mockRoyalFlushModel,
    ]);
  });

  it(`should route ${GameEventType.PLINKO_DROP} to the Plinko model`, () => {
    const randomNumbers = [0.5];
    const result = registry.computeResult(
      GameEventType.PLINKO_DROP,
      randomNumbers,
    );

    expect(mockPlinkoModel.play).toHaveBeenCalledWith(randomNumbers, undefined);
    expect(result.outcome).toBe('Slot 7');
    expect(result.multiplier).toBe(0.5);
  });

  it(`should route ${GameEventType.FLUSH_EVENT} to the Royal Flush model`, () => {
    const randomNumbers = [0.42];
    const result = registry.computeResult(
      GameEventType.FLUSH_EVENT,
      randomNumbers,
      {
        risk_level: 'high',
      },
    );

    expect(mockRoyalFlushModel.play).toHaveBeenCalledWith(randomNumbers, {
      risk_level: 'high',
    });
    expect(result.outcome).toBe('Win 7');
    expect(result.multiplier).toBe(5);
  });

  it('should throw BusinessLogicException for unknown event type', () => {
    expect(() => registry.computeResult('UNKNOWN_EVENT', [0.5])).toThrow(
      BusinessLogicException,
    );
  });

  it('should return correct random number count for each model', () => {
    expect(registry.getRandomNumberCount(GameEventType.PLINKO_DROP)).toBe(1);
    expect(registry.getRandomNumberCount(GameEventType.FLUSH_EVENT)).toBe(1);
  });

  it('should throw on duplicate event type registration', () => {
    const duplicateModel: jest.Mocked<IMathModel> = {
      randomNumberCount: 1,
      isMultiStep: false,
      getEventType: jest.fn().mockReturnValue(GameEventType.PLINKO_DROP),
      play: jest.fn(),
      getMultipliersByRiskLevel: jest.fn(),
    };

    expect(
      () => new MathModelRegistryService([mockPlinkoModel, duplicateModel]),
    ).toThrow(
      `Duplicate math model registration for event type '${GameEventType.PLINKO_DROP}'. Each event type must map to exactly one math model.`,
    );
  });

  it('should include supported types in error details for unknown event type', () => {
    try {
      registry.computeResult('UNKNOWN_EVENT', [0.5]);
      fail('Expected exception');
    } catch (error) {
      expect(error).toBeInstanceOf(BusinessLogicException);
      const response = (error as BusinessLogicException).getResponse() as any;
      expect(response.error.details).toContain(GameEventType.PLINKO_DROP);
      expect(response.error.details).toContain(GameEventType.FLUSH_EVENT);
    }
  });

  it('should return isMultiStep from the resolved model', () => {
    const multiStepModel: jest.Mocked<IMathModel> = {
      randomNumberCount: 1,
      isMultiStep: true,
      getEventType: jest.fn().mockReturnValue('MULTI_STEP_EVENT'),
      play: jest.fn(),
      getMultipliersByRiskLevel: jest.fn(),
    };

    const reg = new MathModelRegistryService([multiStepModel]);
    expect(reg.isMultiStep('MULTI_STEP_EVENT')).toBe(true);
  });

  it('should return false for isMultiStep on single-event models', () => {
    const singleEventModel: jest.Mocked<IMathModel> = {
      randomNumberCount: 1,
      isMultiStep: false,
      getEventType: jest.fn().mockReturnValue('SINGLE_EVENT'),
      play: jest.fn(),
      getMultipliersByRiskLevel: jest.fn(),
    };

    const reg = new MathModelRegistryService([singleEventModel]);
    expect(reg.isMultiStep('SINGLE_EVENT')).toBe(false);
  });

  describe('getMultipliers', () => {
    it('returns multipliers for a known event type', () => {
      const result = registry.getMultipliers(GameEventType.FLUSH_EVENT);

      expect(result).not.toBeNull();
      expect(result).toHaveProperty('LOW');
      expect(result).toHaveProperty('MEDIUM');
      expect(result).toHaveProperty('HIGH');
      expect(Array.isArray(result!['LOW'])).toBe(true);
      expect(mockRoyalFlushModel.getMultipliersByRiskLevel).toHaveBeenCalled();
    });

    it('returns null for an unknown event type', () => {
      const result = registry.getMultipliers('UNKNOWN_EVENT');

      expect(result).toBeNull();
    });
  });
});
