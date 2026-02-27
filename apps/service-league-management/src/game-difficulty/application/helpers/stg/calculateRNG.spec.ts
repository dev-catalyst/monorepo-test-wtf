import { calculateGameDifficultyByRNG } from './calculateRNG';
import { STG_RNG_PROFILES } from './config';
import { STGDifficulty } from './types';

describe('STG calculateGameDifficultyByRNG', () => {
  const baseArgs = {
    previousGamesCount: 10,
    firstPlaces: 2,
    secondPlaces: 3,
    thirdPlaces: 1,
    betAmount: 50,
    regularWalletBalance: 5000,
  };

  it('should return EASY for tier 1 new player with random[2] > 0.5', () => {
    const newPlayerArgs = { ...baseArgs, previousGamesCount: 0 };
    const result = calculateGameDifficultyByRNG(
      [0.01, 0.5, 0.8],
      newPlayerArgs,
      STG_RNG_PROFILES,
    );
    expect(result).toBe(STGDifficulty.EASY);
  });

  it('should return NORMAL for tier 1 new player with random[2] <= 0.5', () => {
    const newPlayerArgs = { ...baseArgs, previousGamesCount: 0 };
    const result = calculateGameDifficultyByRNG(
      [0.01, 0.5, 0.3],
      newPlayerArgs,
      STG_RNG_PROFILES,
    );
    expect(result).toBe(STGDifficulty.NORMAL);
  });

  it('should return NORMAL for tier 1 experienced player with podium', () => {
    const result = calculateGameDifficultyByRNG(
      [0.01, 0.5, 0.8],
      baseArgs,
      STG_RNG_PROFILES,
    );
    expect(result).toBe(STGDifficulty.NORMAL);
  });

  it('should return HARD for tier 2', () => {
    const result = calculateGameDifficultyByRNG(
      [0.15, 0.5, 0.5],
      baseArgs,
      STG_RNG_PROFILES,
    );
    expect(result).toBe(STGDifficulty.HARD);
  });

  it('should return BRUTAL for tier 3', () => {
    const result = calculateGameDifficultyByRNG(
      [0.35, 0.5, 0.5],
      baseArgs,
      STG_RNG_PROFILES,
    );
    expect(result).toBe(STGDifficulty.BRUTAL);
  });

  it('should return NIGHTMARE for tier 4+', () => {
    const result = calculateGameDifficultyByRNG(
      [0.99, 0.5, 0.5],
      baseArgs,
      STG_RNG_PROFILES,
    );
    expect(result).toBe(STGDifficulty.NIGHTMARE);
  });
});
