import { Injectable } from '@nestjs/common';

import { AbstractMathModel, type MathModelData } from './abstract-math-model';

enum PlinkoRiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

/**
 * Binomial probability for 16-row Plinko board.
 * P(slot k) = C(16, k) / 2^16
 *
 * 17 symmetric slots (0–16), monotonically decreasing
 * multipliers from edges to center.
 */
const PLINKO_ROWS = 16;

function binomialProbability(k: number): number {
  let coeff = 1;
  for (let i = 0; i < k; i++) {
    coeff = (coeff * (PLINKO_ROWS - i)) / (i + 1);
  }
  return coeff / 2 ** PLINKO_ROWS;
}

function slot(k: number, multiplier: number) {
  return {
    outcome: `Slot ${k}`,
    multiplier,
    probability: binomialProbability(k),
  };
}

/**
 * Plinko V1 - Certified Math Model
 *
 * 16-row Galton board, 17 slots (0–16)
 * Target RTP: 94.00%
 * Risk Levels: LOW, MEDIUM, HIGH
 * SHA256 integrity hash validates riskLevelTables + targetRTP + version
 */
const PLINKO_MODEL: MathModelData<PlinkoRiskLevel> = {
  name: 'Plinko',
  version: '1.0.0',
  targetRTP: 0.94,
  hash: '0306586ae2752df198afeb479cc9c69945d8289841b647e0211e5a2af58a29c5',
  riskLevelTables: {
    [PlinkoRiskLevel.LOW]: [
      slot(0, 15),
      slot(1, 5),
      slot(2, 2),
      slot(3, 1.5),
      slot(4, 1.3),
      slot(5, 1.1),
      slot(6, 1),
      slot(7, 0.9),
      slot(8, 0.65),
      slot(9, 0.9),
      slot(10, 1),
      slot(11, 1.1),
      slot(12, 1.3),
      slot(13, 1.5),
      slot(14, 2),
      slot(15, 5),
      slot(16, 15),
    ],
    [PlinkoRiskLevel.MEDIUM]: [
      slot(0, 50),
      slot(1, 15),
      slot(2, 5),
      slot(3, 2.5),
      slot(4, 1.5),
      slot(5, 1.2),
      slot(6, 1),
      slot(7, 0.8),
      slot(8, 0.53),
      slot(9, 0.8),
      slot(10, 1),
      slot(11, 1.2),
      slot(12, 1.5),
      slot(13, 2.5),
      slot(14, 5),
      slot(15, 15),
      slot(16, 50),
    ],
    [PlinkoRiskLevel.HIGH]: [
      slot(0, 400),
      slot(1, 70),
      slot(2, 15),
      slot(3, 8),
      slot(4, 4),
      slot(5, 1.5),
      slot(6, 0.86),
      slot(7, 0.2),
      slot(8, 0),
      slot(9, 0.2),
      slot(10, 0.86),
      slot(11, 1.5),
      slot(12, 4),
      slot(13, 8),
      slot(14, 15),
      slot(15, 70),
      slot(16, 400),
    ],
  },
  riskLevelConfig: {
    defaultLevel: PlinkoRiskLevel.MEDIUM,
    availableLevels: [
      PlinkoRiskLevel.LOW,
      PlinkoRiskLevel.MEDIUM,
      PlinkoRiskLevel.HIGH,
    ],
  },
};

@Injectable()
export class PlinkoMathModelService extends AbstractMathModel {
  protected readonly modelData = PLINKO_MODEL;

  getEventType(): string {
    return 'PLINKO_DROP';
  }
}
