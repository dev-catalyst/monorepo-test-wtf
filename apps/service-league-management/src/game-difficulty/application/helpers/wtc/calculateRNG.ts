import { RNGProfile } from '../../../domain/types/rng-profile.interface';
import {
  BaseRNGCalculator,
  RNGCalculationConfig,
} from '../common/base-rng-calculator';
import { CalculateDifficultyArgs, GameDifficulty } from './types';

type FinishPosition = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

/**
 * WTC-specific RNG calculator configuration
 */
const wtcRNGConfig: RNGCalculationConfig<
  GameDifficulty,
  CalculateDifficultyArgs
> = {
  rngProfiles: [], // Will be passed at runtime
  randomNumberCount: 3,
  maxTier: 8,
  tierToDifficulty: (
    tier: number,
    args: CalculateDifficultyArgs,
    randomNumbers: number[],
  ): GameDifficulty => {
    const {
      previousGamesCount: totalRaces,
      firstPlaces: firstPlaceCount,
      secondPlaces: secondPlaceCount,
      thirdPlaces: thirdPlaceCount,
    } = args;

    const position = tier as FinishPosition;

    switch (position) {
      case 1: {
        const noPodium = BaseRNGCalculator.hasNoPodiumFinishes(
          firstPlaceCount,
          secondPlaceCount,
          thirdPlaceCount,
        );
        const isNew = BaseRNGCalculator.isNewPlayer(totalRaces);

        if (isNew || noPodium) {
          // Use third random number for easy/normal decision
          return randomNumbers[2] > 0.5
            ? GameDifficulty.EASY
            : GameDifficulty.NORMAL;
        }

        return GameDifficulty.NORMAL;
      }
      case 2:
        return GameDifficulty.HARD;
      case 3:
        return GameDifficulty.BRUTAL;
      default:
        return GameDifficulty.NIGHTMARE;
    }
  },
};

/**
 * RNG-based difficulty calculation using provably fair random numbers
 * @param randomNumbers - Array of provably fair random numbers (0 to 1) from RNG service
 * @param args - Game difficulty arguments
 * @param rngProfiles - RNG profiles with probabilities
 */
export function calculateGameDifficultyByRNG(
  randomNumbers: number[],
  args: CalculateDifficultyArgs,
  rngProfiles: RNGProfile[],
): GameDifficulty {
  const calculator = new BaseRNGCalculator<
    GameDifficulty,
    CalculateDifficultyArgs
  >({
    ...wtcRNGConfig,
    rngProfiles,
  });

  // Calculate tier with offset for positions 4-8
  const tier = calculator.calculateTierWithOffset(randomNumbers, 5);

  // Map to difficulty
  return wtcRNGConfig.tierToDifficulty(tier, args, randomNumbers);
}
