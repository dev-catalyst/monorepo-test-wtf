import { Injectable } from '@nestjs/common';

import { RiskLevel } from '@wtfstudios/common';
import { GameEventType } from '@wtfstudios/game-client';

import { AbstractMathModel, type MathModelData } from './abstract-math-model';

/**
 * Ladyboy V3 - Certified Math Model
 *
 * Multi-step Chicken Road-style game
 * Target RTP: 94.00%
 * Risk Levels: LOW, MEDIUM, HIGH
 * SHA256 integrity hash validates riskLevelTables + targetRTP + version
 */
export const LADYBOY_MODEL: MathModelData<RiskLevel> = {
  name: 'Ladyboy V3',
  version: '24.0.0',
  targetRTP: 0.94,
  hash: '2bd3b70ad545fda7190a74130a1bfe570abe9be4f6428c90645c2d51c8bcb765',
  riskLevelTables: {
    [RiskLevel.LOW]: [
      { outcome: 'Door 18', multiplier: 50, probability: 0.00004329443199 },
      { outcome: 'Door 17', multiplier: 37.49, probability: 0.00007251411436 },
      { outcome: 'Door 16', multiplier: 28.12, probability: 0.0001455976763 },
      { outcome: 'Door 15', multiplier: 21.09, probability: 0.0003232448581 },
      { outcome: 'Door 14', multiplier: 15.81, probability: 0.0007312504901 },
      { outcome: 'Door 13', multiplier: 11.87, probability: 0.001598036538 },
      { outcome: 'Door 12', multiplier: 8.89, probability: 0.003335853885 },
      { outcome: 'Door 11', multiplier: 6.66, probability: 0.006540393875 },
      { outcome: 'Door 10', multiplier: 4.5, probability: 0.01467623975 },
      { outcome: 'Door 9', multiplier: 3, probability: 0.0296874027 },
      { outcome: 'Door 8', multiplier: 2, probability: 0.05246847516 },
      { outcome: 'Door 7', multiplier: 1.5, probability: 0.07239344467 },
      { outcome: 'Door 6', multiplier: 1.25, probability: 0.08566526027 },
      { outcome: 'Door 5', multiplier: 1, probability: 0.1014055788 },
      { outcome: 'Door 4', multiplier: 0.75, probability: 0.1186202395 },
      { outcome: 'Door 3', multiplier: 0.5, probability: 0.1317452739 },
      { outcome: 'Door 2', multiplier: 0.3, probability: 0.1239380041 },
      { outcome: 'Door 1', multiplier: 0.2, probability: 0.2566098952 },
    ],
    [RiskLevel.MEDIUM]: [
      { outcome: 'Door 19', multiplier: 100, probability: 0.0000291488663 },
      { outcome: 'Door 18', multiplier: 74.97, probability: 0.00003811815886 },
      { outcome: 'Door 17', multiplier: 56.23, probability: 0.0000559436661 },
      { outcome: 'Door 16', multiplier: 42.17, probability: 0.0000960014826 },
      { outcome: 'Door 15', multiplier: 31.63, probability: 0.0001882617328 },
      { outcome: 'Door 14', multiplier: 23.75, probability: 0.0003940913035 },
      { outcome: 'Door 13', multiplier: 17.78, probability: 0.0008390968836 },
      { outcome: 'Door 12', multiplier: 13.31, probability: 0.001740866424 },
      { outcome: 'Door 11', multiplier: 8, probability: 0.005623536895 },
      { outcome: 'Door 10', multiplier: 6, probability: 0.01014170556 },
      { outcome: 'Door 9', multiplier: 5, probability: 0.01431987484 },
      { outcome: 'Door 8', multiplier: 4, probability: 0.0211805486 },
      { outcome: 'Door 7', multiplier: 3, probability: 0.03335808998 },
      { outcome: 'Door 6', multiplier: 1.75, probability: 0.0669871448 },
      { outcome: 'Door 5', multiplier: 1, probability: 0.1115844592 },
      { outcome: 'Door 4', multiplier: 0.75, probability: 0.1332787466 },
      { outcome: 'Door 3', multiplier: 0.5, probability: 0.1552961741 },
      { outcome: 'Door 2', multiplier: 0.3, probability: 0.1600572355 },
      { outcome: 'Door 1', multiplier: 0.2, probability: 0.2847909555 },
    ],
    [RiskLevel.HIGH]: [
      { outcome: 'Door 21', multiplier: 250, probability: 0.00001406280248 },
      {
        outcome: 'Door 20',
        multiplier: 187.43,
        probability: 0.00001847493345,
      },
      {
        outcome: 'Door 19',
        multiplier: 140.58,
        probability: 0.00002584295896,
      },
      {
        outcome: 'Door 18',
        multiplier: 105.43,
        probability: 0.00004020682155,
      },
      { outcome: 'Door 17', multiplier: 79.07, probability: 0.00007083486434 },
      { outcome: 'Door 16', multiplier: 59.37, probability: 0.0001370921144 },
      { outcome: 'Door 15', multiplier: 44.46, probability: 0.000279285924 },
      { outcome: 'Door 14', multiplier: 33.28, probability: 0.0005694659354 },
      { outcome: 'Door 13', multiplier: 25, probability: 0.001119259504 },
      { outcome: 'Door 12', multiplier: 15, probability: 0.003349770253 },
      { outcome: 'Door 11', multiplier: 12, probability: 0.00513636912 },
      { outcome: 'Door 10', multiplier: 8.5, probability: 0.009315323304 },
      { outcome: 'Door 9', multiplier: 6, probability: 0.01565657277 },
      { outcome: 'Door 8', multiplier: 4, probability: 0.02579734769 },
      { outcome: 'Door 7', multiplier: 3, probability: 0.03431074005 },
      { outcome: 'Door 6', multiplier: 1.75, probability: 0.05015293507 },
      { outcome: 'Door 5', multiplier: 1, probability: 0.06010420499 },
      { outcome: 'Door 4', multiplier: 0.75, probability: 0.06061742819 },
      { outcome: 'Door 3', multiplier: 0.5, probability: 0.05564978322 },
      { outcome: 'Door 2', multiplier: 0.3, probability: 0.04248013708 },
      { outcome: 'Door 1', multiplier: 0.2, probability: 0.6351548624 },
    ],
  },
  riskLevelConfig: {
    defaultLevel: RiskLevel.MEDIUM,
    availableLevels: [RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH],
  },
};

@Injectable()
export class LadyboyMathModelService extends AbstractMathModel {
  protected readonly modelData = LADYBOY_MODEL;

  override readonly isMultiStep = true;

  getEventType(): string {
    return GameEventType.LADYBOY_PLAY;
  }
}
