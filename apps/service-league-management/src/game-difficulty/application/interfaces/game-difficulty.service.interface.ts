import type {
  DifficultyCalculationParams,
  GameDifficultyMetadata,
} from '../../domain/types/difficulty-params.interface';

/**
 * Interface for game difficulty calculation service
 */
export interface IGameDifficultyService {
  /**
   * Calculate game difficulty based on player history and context
   */
  calculateDifficulty(
    params: DifficultyCalculationParams,
    useLegacyRng?: boolean,
    randomNumbers?: number[],
  ): GameDifficultyMetadata;
}
