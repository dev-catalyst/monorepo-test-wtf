import { Injectable } from '@nestjs/common';

import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';

import {
  type STGOutcomeResult,
  computeSTGOutcome,
} from '../helpers/stg/stg-math-model';

/**
 * STG Difficulty Calculation Service
 * Uses a certified probability table and cryptographic RNG
 * to predetermine game outcome and map to difficulty params.
 */
@Injectable()
export class StgDifficultyService {
  /**
   * Calculate STG game difficulty and predetermined outcome
   * using the certified math model.
   *
   * @param randomNumber - A single provably fair random number in [0, 1)
   * @returns Outcome result containing difficulty params, outcome, and multiplier
   */
  calculateDifficulty(randomNumber: number): STGOutcomeResult {
    if (randomNumber < 0 || randomNumber >= 1) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_PARAMETER_VALUE,
        'Invalid random number',
        'Random number must be in range [0, 1)',
      );
    }

    return computeSTGOutcome(randomNumber);
  }
}
