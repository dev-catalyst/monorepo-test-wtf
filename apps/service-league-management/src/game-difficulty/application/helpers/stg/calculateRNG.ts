import { RNGProfile } from '../../../domain/types/rng-profile.interface';
import {
  BaseRNGCalculator,
  RNGCalculationConfig,
} from '../common/base-rng-calculator';
import { stgDifficultyParams } from './difficultyParams';
import { STGDifficulty, STGDifficultyArgs } from './types';

type FinishTier = 1 | 2 | 3 | 4;

export function calculateSTGDifficulty(winStreak: number): STGDifficulty {
  if (winStreak >= 4) return STGDifficulty.NIGHTMARE;
  if (winStreak === 3) return STGDifficulty.BRUTAL;
  if (winStreak === 2) return STGDifficulty.HARD;
  if (winStreak === 1) return STGDifficulty.NORMAL;
  return STGDifficulty.EASY;
}

export function getSTGDifficultyParams(winStreak: number) {
  const level = calculateSTGDifficulty(winStreak);
  return stgDifficultyParams[level];
}

/**
 * STG-specific RNG calculator configuration
 */
const stgRNGConfig: RNGCalculationConfig<STGDifficulty, STGDifficultyArgs> = {
  rngProfiles: [], // Will be passed at runtime
  randomNumberCount: 3,
  maxTier: 8, // Tier 4+ with offset
  tierToDifficulty: (
    tier: number,
    args: STGDifficultyArgs,
    randomNumbers: number[],
  ): STGDifficulty => {
    const {
      previousGamesCount: totalRaces,
      firstPlaces: firstPlaceCount,
      secondPlaces: secondPlaceCount,
      thirdPlaces: thirdPlaceCount,
    } = args;

    const finishTier = tier as FinishTier;

    switch (finishTier) {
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
            ? STGDifficulty.EASY
            : STGDifficulty.NORMAL;
        }

        return STGDifficulty.NORMAL;
      }
      case 2:
        return STGDifficulty.HARD;
      case 3:
        return STGDifficulty.BRUTAL;
      default:
        return STGDifficulty.NIGHTMARE;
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
  args: STGDifficultyArgs,
  rngProfiles: RNGProfile[],
): STGDifficulty {
  const calculator = new BaseRNGCalculator<STGDifficulty, STGDifficultyArgs>({
    ...stgRNGConfig,
    rngProfiles,
  });

  // Calculate tier with offset for tiers 4+
  const tier = calculator.calculateTierWithOffset(randomNumbers, 5);

  // Map to difficulty
  return stgRNGConfig.tierToDifficulty(tier, args, randomNumbers);
}
