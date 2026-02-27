import { Injectable } from '@nestjs/common';

import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';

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
 * STG Difficulty Calculation Service
 * Calculates game difficulty based on player performance and game context
 */
@Injectable()
export class StgDifficultyService implements IGameDifficultyService {
  /**
   * Calculate STG game difficulty
   * @param params - Player performance and game context parameters
   * @param useLegacyRng - Whether to use legacy RNG algorithm
   * @param randomNumbers - Provably fair random numbers (required if not using legacy)
   * @returns Game difficulty metadata
   */
  calculateDifficulty(
    params: DifficultyCalculationParams,
    useLegacyRng = false,
    randomNumbers?: number[],
  ): GameDifficultyMetadata {
    if (useLegacyRng) {
      return getSTGDifficultyParams(params.firstPlaces);
    } else {
      if (!randomNumbers || randomNumbers.length < 3) {
        throw new BusinessLogicException(
          ApiErrorCode.MISSING_REQUIRED_PARAMETER,
          'Random numbers are required for provably fair difficulty calculation',
          'At least 3 random numbers must be provided when not using legacy RNG',
        );
      }
      const diffLevel = calculateGameDifficultyByRNG(
        randomNumbers,
        params,
        STG_RNG_PROFILES,
      );
      return stgDifficultyParams[diffLevel];
    }
  }
}
