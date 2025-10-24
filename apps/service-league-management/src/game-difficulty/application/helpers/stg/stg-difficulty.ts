import { getSTGDifficultyParams } from './calculate';
import { calculateGameDifficultyByRNG } from './calculateRNG';
import { STG_RNG_PROFILES } from './config';
import { stgDifficultyParams } from './difficultyParams';
import { STGDifficultyArgs, STGDifficultyParams } from './types';

export function calculateSTGGameDifficulty(
  args: STGDifficultyArgs,
  useLegacyRng: boolean,
): STGDifficultyParams {
  if (useLegacyRng) {
    return getSTGDifficultyParams(args.firstPlaces);
  } else {
    const diffLevel = calculateGameDifficultyByRNG(args, STG_RNG_PROFILES);
    return stgDifficultyParams[diffLevel];
  }
}
