import { Injectable } from '@nestjs/common';

import type {
  GameResult,
  IMathModel,
  IMathModelService,
} from '../../application/boundaries/math-model.interface';
import { secureRandom } from '../utils/secure-rng';

const PLINKO_MULTIPLIERS = [
  110, 41, 10, 5, 3, 1.5, 1, 0.5, 1, 1.5, 3, 5, 10, 41, 110,
];

@Injectable()
export class PlinkoMathModelService implements IMathModelService, IMathModel {
  getEventType(): string {
    return 'PLINKO_DROP';
  }

  play(_betAmount: number, _data?: Record<string, unknown>): GameResult {
    return this.computeResult('PLINKO_DROP', _betAmount, _data);
  }

  computeResult(
    _eventType: string,
    _betAmount: number,
    _data?: Record<string, unknown>,
  ): GameResult {
    // Galton board distribution: 12 binary choices biased toward center
    let slot = 0;
    for (let i = 0; i < 12; i++) {
      slot += secureRandom() < 0.5 ? 0 : 1;
    }
    // slot is 0–12, shift to 0–14 range
    slot = Math.min(slot + 1, PLINKO_MULTIPLIERS.length - 1);

    return {
      outcome: `Slot ${slot}`,
      result: slot,
      multiplier: PLINKO_MULTIPLIERS[slot],
    };
  }
}
