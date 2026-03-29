import { RiskLevel } from '@wtfstudios/common';

import { AbstractMathModel, type MathModelData } from '../abstract-math-model';

const TEST_MODEL: MathModelData<RiskLevel> = {
  name: 'Test Model',
  version: '1.0.0',
  targetRTP: 0.94,
  hash: '', // Won't be validated in these tests
  riskLevelTables: {
    [RiskLevel.LOW]: [
      { outcome: 'Win 1', multiplier: 2, probability: 0.5 },
      { outcome: 'Win 2', multiplier: 5, probability: 0.5 },
    ],
    [RiskLevel.MEDIUM]: [
      { outcome: 'Win 1', multiplier: 3, probability: 0.4 },
      { outcome: 'Win 2', multiplier: 10, probability: 0.6 },
    ],
    [RiskLevel.HIGH]: [
      { outcome: 'Win 1', multiplier: 1, probability: 0.7 },
      { outcome: 'Win 2', multiplier: 25, probability: 0.3 },
    ],
  },
  riskLevelConfig: {
    defaultLevel: RiskLevel.MEDIUM,
    availableLevels: [RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH],
  },
};

class TestMathModel extends AbstractMathModel {
  protected readonly modelData = TEST_MODEL;

  getEventType(): string {
    return 'TEST_EVENT';
  }
}

describe('AbstractMathModel.getMultipliersByRiskLevel', () => {
  let model: TestMathModel;

  beforeEach(() => {
    model = new TestMathModel();
  });

  it('returns multiplier arrays keyed by risk level', () => {
    const result = model.getMultipliersByRiskLevel();

    expect(result).toEqual({
      [RiskLevel.LOW]: [2, 5],
      [RiskLevel.MEDIUM]: [3, 10],
      [RiskLevel.HIGH]: [1, 25],
    });
  });

  it('returns values in the same order as the probability table', () => {
    const result = model.getMultipliersByRiskLevel();

    expect(result[RiskLevel.LOW]).toEqual([2, 5]);
    expect(result[RiskLevel.HIGH]).toEqual([1, 25]);
  });
});
