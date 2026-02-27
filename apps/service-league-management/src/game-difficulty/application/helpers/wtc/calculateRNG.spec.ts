import { calculateGameDifficultyByRNG } from './calculateRNG';
import { WTC_RNG_PROFILES } from './config';
import { GameDifficulty } from './types';

describe('WTC calculateGameDifficultyByRNG', () => {
  const baseArgs = {
    previousGamesCount: 10,
    firstPlaces: 2,
    secondPlaces: 3,
    thirdPlaces: 1,
    betAmount: 50,
    regularWalletBalance: 5000,
  };

  it('should return EASY/NORMAL for tier 1 new player', () => {
    const newPlayerArgs = { ...baseArgs, previousGamesCount: 0 };
    // Low random[0] -> tier 1, random[2] > 0.5 -> EASY
    const result = calculateGameDifficultyByRNG(
      [0.01, 0.5, 0.8],
      newPlayerArgs,
      WTC_RNG_PROFILES,
    );
    expect(result).toBe(GameDifficulty.EASY);
  });

  it('should return NORMAL for tier 1 new player when random[2] <= 0.5', () => {
    const newPlayerArgs = { ...baseArgs, previousGamesCount: 0 };
    const result = calculateGameDifficultyByRNG(
      [0.01, 0.5, 0.3],
      newPlayerArgs,
      WTC_RNG_PROFILES,
    );
    expect(result).toBe(GameDifficulty.NORMAL);
  });

  it('should return NORMAL for tier 1 experienced player with podium', () => {
    const result = calculateGameDifficultyByRNG(
      [0.01, 0.5, 0.8],
      baseArgs,
      WTC_RNG_PROFILES,
    );
    expect(result).toBe(GameDifficulty.NORMAL);
  });

  it('should return HARD for tier 2', () => {
    // random[0] = 0.15 -> cumulative 0.1 + 0.12 = 0.22, so 0.15 is in tier 2
    const result = calculateGameDifficultyByRNG(
      [0.15, 0.5, 0.5],
      baseArgs,
      WTC_RNG_PROFILES,
    );
    expect(result).toBe(GameDifficulty.HARD);
  });

  it('should return BRUTAL for tier 3', () => {
    // random[0] = 0.35 -> cumulative 0.1+0.12+0.2 = 0.42, so 0.35 is in tier 3
    const result = calculateGameDifficultyByRNG(
      [0.35, 0.5, 0.5],
      baseArgs,
      WTC_RNG_PROFILES,
    );
    expect(result).toBe(GameDifficulty.BRUTAL);
  });

  it('should return NIGHTMARE for tier 4+', () => {
    // random[0] = 0.99 -> beyond all profiles
    const result = calculateGameDifficultyByRNG(
      [0.99, 0.5, 0.5],
      baseArgs,
      WTC_RNG_PROFILES,
    );
    expect(result).toBe(GameDifficulty.NIGHTMARE);
  });

  it('should return EASY for no-podium player at tier 1', () => {
    const noPodiumArgs = {
      ...baseArgs,
      previousGamesCount: 5,
      firstPlaces: 0,
      secondPlaces: 0,
      thirdPlaces: 0,
    };
    const result = calculateGameDifficultyByRNG(
      [0.01, 0.5, 0.8],
      noPodiumArgs,
      WTC_RNG_PROFILES,
    );
    expect(result).toBe(GameDifficulty.EASY);
  });
});
