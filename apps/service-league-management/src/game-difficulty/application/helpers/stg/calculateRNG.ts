import { RNGProfile } from '../../../domain/types/rng-profile.interface';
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

// Simplified RNG-based difficulty calculation
export function calculateGameDifficultyByRNG(
  args: STGDifficultyArgs,
  rngProfiles: RNGProfile[],
): STGDifficulty {
  const {
    previousGamesCount: totalRaces,
    firstPlaces: firstPlaceCount,
    secondPlaces: secondPlaceCount,
    thirdPlaces: thirdPlaceCount,
    // regularWalletBalance,
    // betAmount,
  } = args;

  const u = Math.random();
  let tier: FinishTier;
  const p1 = rngProfiles[0].probability;
  const p2 = rngProfiles[1].probability;
  const p3 = rngProfiles[2].probability;

  if (u < p1) tier = 1;
  else if (u < p1 + p2) tier = 2;
  else if (u < p1 + p2 + p3) tier = 3;
  else {
    // Tier 4+
    tier = (4 + Math.floor(Math.random() * 5)) as FinishTier;
  }

  switch (tier) {
    case 1: {
      const noPodium =
        firstPlaceCount === 0 &&
        secondPlaceCount === 0 &&
        thirdPlaceCount === 0;

      if (totalRaces === 0 || noPodium) {
        // Check new user with no game history or no podiums yet
        return Math.random() > 0.5 ? STGDifficulty.EASY : STGDifficulty.NORMAL;
      }

      return STGDifficulty.NORMAL;
    } // '1st-or-worse'
    case 2:
      return STGDifficulty.HARD; // '2nd-or-worse'
    case 3:
      return STGDifficulty.BRUTAL; // '3rd-or-worse'
    default:
      return STGDifficulty.NIGHTMARE;
  }
}
