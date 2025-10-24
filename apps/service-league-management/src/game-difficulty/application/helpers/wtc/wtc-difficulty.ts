import { calculateGameDifficulty } from './calculate';
import { calculateGameDifficultyByRNG } from './calculateRNG';
import { WTC_RNG_PROFILES } from './config';
import { difficultyParams, getChosenBots } from './difficultyParams';
import { CalculateDifficultyArgs, DifficultyParams } from './types';

export function calculateWTCGameDifficulty(
  args: CalculateDifficultyArgs,
  useLegacyRng: boolean,
): DifficultyParams {
  if (useLegacyRng) {
    const diffLevel = calculateGameDifficulty(args);
    const diffParams = difficultyParams[diffLevel];

    return {
      ...diffParams,
      level: diffLevel,
      chosenBotIndexes: getChosenBots(diffParams.guaranteedPosition),
    };
  } else {
    const diffLevel = calculateGameDifficultyByRNG(args, WTC_RNG_PROFILES);
    const diffParams = difficultyParams[diffLevel];

    return {
      ...diffParams,
      level: diffLevel,
      chosenBotIndexes: getChosenBots(diffParams.guaranteedPosition),
    };
  }
}
