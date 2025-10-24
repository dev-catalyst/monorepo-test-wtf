import { Injectable } from '@nestjs/common';

import type {
  DifficultyCalculationParams,
  GameDifficultyMetadata,
} from '../../domain/types/difficulty-params.interface';
import { getSTGDifficultyParams } from '../helpers/stg/calculate';
import { calculateGameDifficultyByRNG } from '../helpers/stg/calculateRNG';
import { STG_RNG_PROFILES } from '../helpers/stg/config';
import { stgDifficultyParams } from '../helpers/stg/difficultyParams';
import type { IGameDifficultyService } from '../interfaces/game-difficulty.service.interface';

/**
 * STG (Shoot The Goal) Difficulty Calculation Service
 * Calculates game difficulty based on player performance and game context
 */
@Injectable()
export class StgDifficultyService implements IGameDifficultyService {
  /**
   * Calculate STG game difficulty
   * @param params - Player performance and game context parameters
   * @param useLegacyRng - Whether to use legacy RNG algorithm
   * @returns Game difficulty metadata
   */
  calculateDifficulty(
    params: DifficultyCalculationParams,
    useLegacyRng = false,
  ): GameDifficultyMetadata {
    if (useLegacyRng) {
      return getSTGDifficultyParams(params.firstPlaces);
    } else {
      const diffLevel = calculateGameDifficultyByRNG(params, STG_RNG_PROFILES);
      return stgDifficultyParams[diffLevel];
    }
  }
}
