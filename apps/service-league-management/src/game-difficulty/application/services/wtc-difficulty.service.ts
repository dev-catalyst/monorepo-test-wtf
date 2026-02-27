import { Injectable } from '@nestjs/common';

import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';

import type {
  DifficultyCalculationParams,
  GameDifficultyMetadata,
} from '../../domain/types/difficulty-params.interface';
import { calculateGameDifficulty } from '../helpers/wtc/calculate';
import { calculateGameDifficultyByRNG } from '../helpers/wtc/calculateRNG';
import { WTC_RNG_PROFILES } from '../helpers/wtc/config';
import {
  difficultyParams,
  getChosenBots,
} from '../helpers/wtc/difficultyParams';
import type { IGameDifficultyService } from '../interfaces/game-difficulty.service.interface';

/**
 * WTC Difficulty Calculation Service
 * Calculates game difficulty based on player performance and game context
 */
@Injectable()
export class WtcDifficultyService implements IGameDifficultyService {
  /**
   * Calculate WTC game difficulty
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
    let diffLevel: number;

    if (useLegacyRng) {
      diffLevel = calculateGameDifficulty(params);
    } else {
      if (!randomNumbers || randomNumbers.length < 3) {
        throw new BusinessLogicException(
          ApiErrorCode.MISSING_REQUIRED_PARAMETER,
          'Random numbers are required for provably fair difficulty calculation',
          'At least 3 random numbers must be provided when not using legacy RNG',
        );
      }
      diffLevel = calculateGameDifficultyByRNG(
        randomNumbers,
        params,
        WTC_RNG_PROFILES,
      );
    }

    // @ts-expect-error unknown type of diffLevel, but we know it's a valid key in difficultyParams
    const diffParams = difficultyParams[diffLevel];

    return {
      ...diffParams,
      level: diffLevel,
      chosenBotIndexes: getChosenBots(diffParams.guaranteedPosition),
    };
  }
}
