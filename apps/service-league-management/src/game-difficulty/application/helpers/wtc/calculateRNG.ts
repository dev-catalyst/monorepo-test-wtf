import { RNGProfile } from '../../../domain/types/rng-profile.interface';
import { CalculateDifficultyArgs, GameDifficulty } from './types';

type FinishPosition = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

// Simplified RNG-based difficulty calculation
export function calculateGameDifficultyByRNG(
  args: CalculateDifficultyArgs,
  rngProfiles: RNGProfile[],
): GameDifficulty {
  const {
    previousGamesCount: totalRaces,
    firstPlaces: firstPlaceCount,
    secondPlaces: secondPlaceCount,
    thirdPlaces: thirdPlaceCount,
    // regularWalletBalance,
    // betAmount,
  } = args;

  const u = Math.random();
  let position: FinishPosition;
  const p1 = rngProfiles[0].probability;
  const p2 = rngProfiles[1].probability;
  const p3 = rngProfiles[2].probability;

  if (u < p1) position = 1;
  else if (u < p1 + p2) position = 2;
  else if (u < p1 + p2 + p3) position = 3;
  else {
    // Rank 4 to 8
    position = (4 + Math.floor(Math.random() * 5)) as FinishPosition;
  }

  switch (position) {
    case 1: {
      const noPodium =
        firstPlaceCount === 0 &&
        secondPlaceCount === 0 &&
        thirdPlaceCount === 0;

      if (totalRaces === 0 || noPodium) {
        // Check new user with no game history or no podiums yet
        return Math.random() > 0.5
          ? GameDifficulty.EASY
          : GameDifficulty.NORMAL;
      }

      return GameDifficulty.NORMAL;
    } // '1st-or-worse'
    case 2:
      return GameDifficulty.HARD; // '2nd-or-worse'
    case 3:
      return GameDifficulty.BRUTAL; // '3rd-or-worse'
    default:
      return GameDifficulty.NIGHTMARE;
  }
}
