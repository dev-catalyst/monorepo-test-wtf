import {
  HIGH_BET_RATES,
  LOW_BET_MAX,
  LOW_BET_MIN,
  LOW_BET_RATES,
  MEDIUM_BET_MAX,
  MEDIUM_BET_MIN,
  MEDIUM_BET_RATES,
  NEW_USER_RATES,
  NEW_USER_THRESHOLD,
} from './config';

import {
  CalculateDifficultyArgs,
  DifficultyParams,
  GameDifficulty,
} from './types';

import { difficultyParams, getChosenBots } from './difficultyParams';

export function calculateGameDifficulty(
  args: CalculateDifficultyArgs,
): GameDifficulty {
  const {
    previousGamesCount: totalRaces,
    firstPlaces: firstPlaceCount,
    secondPlaces: secondPlaceCount,
    thirdPlaces: thirdPlaceCount,
    regularWalletBalance,
    betAmount,
  } = args;

  if (regularWalletBalance !== undefined && regularWalletBalance < 0.01) {
    return GameDifficulty.NIGHTMARE; // If wallet balance is too low, set to nightmare difficulty
  }

  if (totalRaces === 0) {
    return Math.random() > 0.5 ? GameDifficulty.EASY : GameDifficulty.NORMAL; // New user with no history
  }

  // Determine if user is new
  const isNewUser = totalRaces < NEW_USER_THRESHOLD;

  // Determine bet category
  let rateThresholds;

  if (isNewUser && betAmount >= MEDIUM_BET_MAX) {
    rateThresholds = MEDIUM_BET_RATES;
  } else if (isNewUser) {
    rateThresholds = NEW_USER_RATES;
  } else if (betAmount >= LOW_BET_MIN && betAmount <= LOW_BET_MAX) {
    rateThresholds = LOW_BET_RATES;
  } else if (betAmount >= MEDIUM_BET_MIN && betAmount <= MEDIUM_BET_MAX) {
    rateThresholds = MEDIUM_BET_RATES;
  } else if (betAmount > MEDIUM_BET_MAX) {
    rateThresholds = HIGH_BET_RATES;
  } else {
    rateThresholds = LOW_BET_RATES;
  }

  // Calculate current strike rates
  const firstPlaceRate = firstPlaceCount / totalRaces;
  const secondPlaceRate = secondPlaceCount / totalRaces;
  const thirdPlaceRate = thirdPlaceCount / totalRaces;

  // Determine maximum allowed position based on strike rates
  const canWinFirst = firstPlaceRate <= rateThresholds.first;
  const canWinSecond = secondPlaceRate <= rateThresholds.second;
  const canWinThird = thirdPlaceRate <= rateThresholds.third;

  // log('Calculated rates:', {
  //   isNewUser,
  //   rateThresholds,
  //   firstPlaceRate,
  //   secondPlaceRate,
  //   thirdPlaceRate,
  //   canWinFirst,
  //   canWinSecond,
  //   canWinThird,
  // })

  const noPodium =
    firstPlaceCount === 0 && secondPlaceCount === 0 && thirdPlaceCount === 0;

  if (noPodium)
    return Math.random() > 0.5 ? GameDifficulty.EASY : GameDifficulty.NORMAL;

  if (canWinFirst && canWinSecond && canWinThird) return GameDifficulty.NORMAL;
  if (canWinSecond && canWinThird) return GameDifficulty.HARD; // No 1st win, can win 2nd or 3rd
  if (canWinThird) return GameDifficulty.BRUTAL; // No 1st or 2nd win, can win 3rd only

  return GameDifficulty.NIGHTMARE; // Cannot win any position
}

export function getDifficultyParams(
  args: CalculateDifficultyArgs,
): DifficultyParams {
  const difficulty = calculateGameDifficulty(args);

  const params = difficultyParams[difficulty] || {};

  return {
    ...params,
    level: difficulty,
    chosenBotIndexes: getChosenBots(params.guaranteedPosition),
  };
}
