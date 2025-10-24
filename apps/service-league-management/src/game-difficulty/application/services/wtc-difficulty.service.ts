import { Injectable } from '@nestjs/common';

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
 * WTC (Win The Cup) Difficulty Calculation Service
 * Calculates game difficulty based on player performance and game context
 */
@Injectable()
export class WtcDifficultyService implements IGameDifficultyService {
  /**
   * Calculate WTC game difficulty
   * @param params - Player performance and game context parameters
   * @param useLegacyRng - Whether to use legacy RNG algorithm
   * @returns Game difficulty metadata
   */
  calculateDifficulty(
    params: DifficultyCalculationParams,
    useLegacyRng = false,
  ): GameDifficultyMetadata {
    let diffLevel: number;

    if (useLegacyRng) {
      diffLevel = calculateGameDifficulty(params);
    } else {
      diffLevel = calculateGameDifficultyByRNG(params, WTC_RNG_PROFILES);
    }

    const diffParams = difficultyParams[diffLevel];

    return {
      ...diffParams,
      level: diffLevel,
      chosenBotIndexes: getChosenBots(diffParams.guaranteedPosition),
    };
  }
}
