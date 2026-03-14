import { Injectable } from '@nestjs/common';

import { AbstractMathModel, type MathModelData } from './abstract-math-model';

enum RoyalFlushRiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

/**
 * Royal Flush V7 - Certified Math Model
 *
 * Target RTP: 94.00%
 * Risk Levels: LOW, MEDIUM, HIGH
 * No 0x outcomes - all outcomes pay at least 0.25x
 * SHA256 integrity hash validates riskLevelTables + targetRTP + version
 */
const ROYAL_FLUSH_MODEL: MathModelData<RoyalFlushRiskLevel> = {
  name: 'Royal Flush V7',
  version: '13.0.0',
  targetRTP: 0.94,
  hash: 'ce5b1dbbb6edac07dc6c252deade7cb23081a3fadb1a778d69528bb7251d5dac',
  riskLevelTables: {
    [RoyalFlushRiskLevel.LOW]: [
      { outcome: 'Win 17', multiplier: 50, probability: 0.00002172338378 },
      { outcome: 'Win 16', multiplier: 35, probability: 0.00002529958151 },
      { outcome: 'Win 15', multiplier: 25, probability: 0.00003478013219 },
      { outcome: 'Win 14', multiplier: 15.02, probability: 0.000141561311 },
      { outcome: 'Win 13', multiplier: 9.98, probability: 0.0006821710014 },
      { outcome: 'Win 12', multiplier: 7.46, probability: 0.00196535072 },
      { outcome: 'Win 11', multiplier: 5.04, probability: 0.006820374648 },
      { outcome: 'Win 10', multiplier: 3.5, probability: 0.01761469351 },
      { outcome: 'Win 9', multiplier: 2.5, probability: 0.03522128541 },
      { outcome: 'Win 8', multiplier: 2, probability: 0.05060066598 },
      { outcome: 'Win 7', multiplier: 1.75, probability: 0.06056024625 },
      { outcome: 'Win 6', multiplier: 1.5, probability: 0.07198498292 },
      { outcome: 'Win 5', multiplier: 1.25, probability: 0.08414382214 },
      { outcome: 'Win 4', multiplier: 1, probability: 0.09490849221 },
      { outcome: 'Win 3', multiplier: 0.75, probability: 0.09882812712 },
      { outcome: 'Win 2', multiplier: 0.5, probability: 0.08401388337 },
      { outcome: 'Win 1', multiplier: 0.25, probability: 0.3924325403 },
    ],
    [RoyalFlushRiskLevel.MEDIUM]: [
      { outcome: 'Win 18', multiplier: 100, probability: 0.0000233364514 },
      { outcome: 'Win 17', multiplier: 70, probability: 0.00002770558226 },
      { outcome: 'Win 16', multiplier: 50, probability: 0.00003317630415 },
      { outcome: 'Win 15', multiplier: 30.04, probability: 0.00006681859725 },
      { outcome: 'Win 14', multiplier: 19.96, probability: 0.0002391219288 },
      { outcome: 'Win 13', multiplier: 14.92, probability: 0.0006856451722 },
      { outcome: 'Win 12', multiplier: 10.08, probability: 0.002573206741 },
      { outcome: 'Win 11', multiplier: 7, probability: 0.007315901023 },
      { outcome: 'Win 10', multiplier: 5, probability: 0.016063825 },
      { outcome: 'Win 9', multiplier: 4, probability: 0.02457759893 },
      { outcome: 'Win 8', multiplier: 3, probability: 0.03793652104 },
      { outcome: 'Win 7', multiplier: 2, probability: 0.05614886481 },
      { outcome: 'Win 6', multiplier: 1.5, probability: 0.06344841997 },
      { outcome: 'Win 5', multiplier: 1.25, probability: 0.06412375374 },
      { outcome: 'Win 4', multiplier: 1, probability: 0.06053143958 },
      { outcome: 'Win 3', multiplier: 0.75, probability: 0.05010724935 },
      { outcome: 'Win 2', multiplier: 0.5, probability: 0.03083448534 },
      { outcome: 'Win 1', multiplier: 0.25, probability: 0.5852629304 },
    ],
    [RoyalFlushRiskLevel.HIGH]: [
      { outcome: 'Win 19', multiplier: 250, probability: 0.00001672658757 },
      { outcome: 'WIn 18', multiplier: 175, probability: 0.00002128896397 },
      { outcome: 'Win 17', multiplier: 125, probability: 0.00002602658047 },
      { outcome: 'Win 16', multiplier: 75.11, probability: 0.0000336614997 },
      { outcome: 'Win 15', multiplier: 49.89, probability: 0.00004172580201 },
      { outcome: 'Win 14', multiplier: 37.29, probability: 0.00005568337273 },
      { outcome: 'Win 13', multiplier: 25.21, probability: 0.0001361616256 },
      { outcome: 'Win 12', multiplier: 20, probability: 0.0002981516798 },
      { outcome: 'Win 11', multiplier: 15, probability: 0.000844742094 },
      { outcome: 'Win 10', multiplier: 10, probability: 0.003312952384 },
      { outcome: 'Win 9', multiplier: 6.5, probability: 0.01108918389 },
      { outcome: 'Win 8', multiplier: 4, probability: 0.03086542642 },
      { outcome: 'Win 7', multiplier: 3, probability: 0.04764203785 },
      { outcome: 'Win 6', multiplier: 2, probability: 0.07051374954 },
      { outcome: 'Win 5', multiplier: 1.25, probability: 0.08052889985 },
      { outcome: 'Win 4', multiplier: 1, probability: 0.07601754345 },
      { outcome: 'Win 3', multiplier: 0.75, probability: 0.06292647309 },
      { outcome: 'Win 2', multiplier: 0.5, probability: 0.03872304781 },
      { outcome: 'Win 1', multiplier: 0.25, probability: 0.5769065175 },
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
export class RoyalFlushMathModelService extends AbstractMathModel {
  protected readonly modelData = ROYAL_FLUSH_MODEL;

  getEventType(): string {
    return 'FLUSH_EVENT';
  }
}
