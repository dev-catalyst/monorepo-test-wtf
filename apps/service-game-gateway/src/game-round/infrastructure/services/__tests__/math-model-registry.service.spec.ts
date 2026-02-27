import { BusinessLogicException } from '@wtfstudios/common';

import type { IMathModel } from '../../../application/boundaries/math-model.interface';
import { MathModelRegistryService } from '../math-model-registry.service';

describe('MathModelRegistryService', () => {
  let registry: MathModelRegistryService;
  let mockPlinkoModel: jest.Mocked<IMathModel>;
  let mockRoyalFlushModel: jest.Mocked<IMathModel>;

  beforeEach(() => {
    mockPlinkoModel = {
      randomNumberCount: 1,
      getEventType: jest.fn().mockReturnValue('PLINKO_DROP'),
      play: jest.fn().mockReturnValue({
        outcome: 'Slot 7',
        result: 7,
        multiplier: 0.5,
      }),
    };

    mockRoyalFlushModel = {
      randomNumberCount: 1,
      getEventType: jest.fn().mockReturnValue('FLUSH_EVENT'),
      play: jest.fn().mockReturnValue({
        outcome: 'Win 7',
        result: 9,
        multiplier: 5,
      }),
    };

    registry = new MathModelRegistryService([
      mockPlinkoModel,
      mockRoyalFlushModel,
    ]);
  });

  it('should route PLINKO_DROP to the Plinko model', () => {
    const randomNumbers = [0.5];
    const result = registry.computeResult('PLINKO_DROP', randomNumbers);

    expect(mockPlinkoModel.play).toHaveBeenCalledWith(randomNumbers, undefined);
    expect(result.outcome).toBe('Slot 7');
    expect(result.multiplier).toBe(0.5);
  });

  it('should route FLUSH_EVENT to the Royal Flush model', () => {
    const randomNumbers = [0.42];
    const result = registry.computeResult('FLUSH_EVENT', randomNumbers, {
      risk_level: 'high',
    });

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
    expect(registry.getRandomNumberCount('PLINKO_DROP')).toBe(1);
    expect(registry.getRandomNumberCount('FLUSH_EVENT')).toBe(1);
  });

  it('should throw on duplicate event type registration', () => {
    const duplicateModel: jest.Mocked<IMathModel> = {
      randomNumberCount: 1,
      getEventType: jest.fn().mockReturnValue('PLINKO_DROP'),
      play: jest.fn(),
    };

    expect(
      () => new MathModelRegistryService([mockPlinkoModel, duplicateModel]),
    ).toThrow("Duplicate math model registration for event type 'PLINKO_DROP'");
  });

  it('should include supported types in error details for unknown event type', () => {
    try {
      registry.computeResult('UNKNOWN_EVENT', [0.5]);
      fail('Expected exception');
    } catch (error) {
      expect(error).toBeInstanceOf(BusinessLogicException);
      const response = (error as BusinessLogicException).getResponse() as any;
      expect(response.error.details).toContain('PLINKO_DROP');
      expect(response.error.details).toContain('FLUSH_EVENT');
    }
  });
});
