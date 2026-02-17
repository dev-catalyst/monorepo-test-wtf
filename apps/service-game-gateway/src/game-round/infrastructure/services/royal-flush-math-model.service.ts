import { Injectable } from '@nestjs/common';

import type {
  GameResult,
  IMathModelService,
} from '../../application/boundaries/math-model.interface';
import { AbstractMathModel, type MathModelData } from './abstract-math-model';

enum RoyalFlushRiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

/**
 * Royal Flush V6 - Certified Math Model
 *
 * Target RTP: 94.00%
 * Risk Levels: LOW, MEDIUM, HIGH
 * SHA256 integrity hash validates riskLevelTables + targetRTP + version
 */
const ROYAL_FLUSH_MODEL: MathModelData<RoyalFlushRiskLevel> = {
  name: 'Royal Flush',
  version: '6.0.0',
  targetRTP: 0.94,
  hash: '2fb8e49e28410891630a7e869ed58c5c28de7675ad9fe3ff5cd021b26532b163',
  riskLevelTables: {
    [RoyalFlushRiskLevel.LOW]: [
      { outcome: 'No Win', multiplier: 0, probability: 0.353269248 },
      { outcome: 'Win 15', multiplier: 50, probability: 0.0001789484629 },
      { outcome: 'Win 14', multiplier: 35, probability: 0.0002296991269 },
      { outcome: 'Win 13', multiplier: 25, probability: 0.0002907026356 },
      { outcome: 'Win 12', multiplier: 15, probability: 0.008765418661 },
      { outcome: 'Win 11', multiplier: 10, probability: 0.01164223993 },
      { outcome: 'Win 10', multiplier: 7, probability: 0.01494403642 },
      { outcome: 'Win 9', multiplier: 5, probability: 0.01891287457 },
      { outcome: 'Win 8', multiplier: 3.5, probability: 0.02427665879 },
      { outcome: 'Win 7', multiplier: 2.5, probability: 0.03072405539 },
      { outcome: 'Win 6', multiplier: 1.5, probability: 0.0439311593 },
      { outcome: 'Win 5', multiplier: 1, probability: 0.05834942026 },
      { outcome: 'Win 4', multiplier: 0.7, probability: 0.07489760274 },
      { outcome: 'Win 3', multiplier: 0.5, probability: 0.09478891287 },
      { outcome: 'Win 2', multiplier: 0.4, probability: 0.1108139795 },
      { outcome: 'Win 1', multiplier: 0.25, probability: 0.1539850432 },
    ],
    [RoyalFlushRiskLevel.MEDIUM]: [
      { outcome: 'Win 15', multiplier: 100, probability: 0.00003083586197 },
      { outcome: 'Win 14', multiplier: 70, probability: 0.00008892338012 },
      { outcome: 'Win 13', multiplier: 50, probability: 0.0002254010568 },
      { outcome: 'Win 12', multiplier: 30, probability: 0.0008139482436 },
      { outcome: 'Win 11', multiplier: 20, probability: 0.002020618422 },
      { outcome: 'Win 10', multiplier: 15, probability: 0.003631113994 },
      { outcome: 'Win 9', multiplier: 10, probability: 0.007633157606 },
      { outcome: 'Win 8', multiplier: 7, probability: 0.01353984948 },
      { outcome: 'Win 7', multiplier: 5, probability: 0.02169990457 },
      { outcome: 'Win 6', multiplier: 3, probability: 0.03906924184 },
      { outcome: 'Win 5', multiplier: 2, probability: 0.05582160498 },
      { outcome: 'Win 4', multiplier: 1.5, probability: 0.06778472144 },
      { outcome: 'Win 3', multiplier: 1, probability: 0.08201173124 },
      { outcome: 'Win 2', multiplier: 0.7, probability: 0.08948192615 },
      { outcome: 'Win 1', multiplier: 0.5, probability: 0.09067411248 },
      { outcome: 'No Win', multiplier: 0, probability: 0.5254729093 },
    ],
    [RoyalFlushRiskLevel.HIGH]: [
      { outcome: 'Win 15', multiplier: 250, probability: 0.00004938019999 },
      { outcome: 'Win 14', multiplier: 175, probability: 0.00006393905508 },
      { outcome: 'Win 13', multiplier: 125, probability: 0.00008425912005 },
      { outcome: 'Win 12', multiplier: 80, probability: 0.0001578370555 },
      { outcome: 'Win 11', multiplier: 50, probability: 0.0005152135729 },
      { outcome: 'Win 10', multiplier: 35, probability: 0.001435282754 },
      { outcome: 'Win 9', multiplier: 25, probability: 0.003467035102 },
      { outcome: 'Win 8', multiplier: 20, probability: 0.005756007809 },
      { outcome: 'Win 7', multiplier: 12.5, probability: 0.0132279311 },
      { outcome: 'Win 6', multiplier: 7.5, probability: 0.02228812911 },
      { outcome: 'Win 5', multiplier: 5, probability: 0.02526000085 },
      { outcome: 'Win 4', multiplier: 3.5, probability: 0.02284080739 },
      { outcome: 'Win 3', multiplier: 2.5, probability: 0.0173427604 },
      { outcome: 'Win 2', multiplier: 2, probability: 0.01312684044 },
      { outcome: 'Win 1', multiplier: 1.25, probability: 0.005720906493 },
      { outcome: 'No Win', multiplier: 0, probability: 0.8686636696 },
    ],
  },
  riskLevelConfig: {
    defaultLevel: RoyalFlushRiskLevel.MEDIUM,
    availableLevels: [
      RoyalFlushRiskLevel.LOW,
      RoyalFlushRiskLevel.MEDIUM,
      RoyalFlushRiskLevel.HIGH,
    ],
  },
};

@Injectable()
export class RoyalFlushMathModelService
  extends AbstractMathModel
  implements IMathModelService
{
  protected readonly modelData = ROYAL_FLUSH_MODEL;

  getEventType(): string {
    return 'FLUSH_EVENT';
  }

  computeResult(
    _eventType: string,
    _betAmount: number,
    data?: Record<string, unknown>,
  ): GameResult {
    return this.play(_betAmount, data);
  }
}
