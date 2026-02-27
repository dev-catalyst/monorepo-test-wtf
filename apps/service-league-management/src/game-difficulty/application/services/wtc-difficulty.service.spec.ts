import { BusinessLogicException } from '@wtfstudios/common';

import { WtcDifficultyService } from './wtc-difficulty.service';

describe('WtcDifficultyService', () => {
  let service: WtcDifficultyService;

  const params = {
    previousGamesCount: 10,
    firstPlaces: 2,
    secondPlaces: 3,
    thirdPlaces: 1,
    betAmount: 50,
    regularWalletBalance: 5000,
  };

  beforeEach(() => {
    service = new WtcDifficultyService();
  });

  it('should calculate difficulty using RNG when useLegacyRng is false', () => {
    const result = service.calculateDifficulty(params, false, [0.01, 0.5, 0.8]);

    expect(result).toBeDefined();
    expect(result.level).toBeDefined();
  });

  it('should throw BusinessLogicException when random numbers missing for non-legacy mode', () => {
    expect(() => service.calculateDifficulty(params, false)).toThrow(
      BusinessLogicException,
    );
  });

  it('should throw BusinessLogicException when not enough random numbers', () => {
    expect(() => service.calculateDifficulty(params, false, [0.5])).toThrow(
      BusinessLogicException,
    );
  });

  it('should calculate difficulty using legacy algorithm', () => {
    const result = service.calculateDifficulty(params, true);

    expect(result).toBeDefined();
    expect(result.level).toBeDefined();
  });

  it('should return chosenBotIndexes in result', () => {
    const result = service.calculateDifficulty(params, false, [0.01, 0.5, 0.8]);

    expect(result.chosenBotIndexes).toBeDefined();
    expect(Array.isArray(result.chosenBotIndexes)).toBe(true);
  });
});
