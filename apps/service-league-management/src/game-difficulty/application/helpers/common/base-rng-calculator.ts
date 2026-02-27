import { RNGProfile } from '../../../domain/types/rng-profile.interface';

/**
 * Generic configuration for RNG-based difficulty calculation
 */
export interface RNGCalculationConfig<TDifficulty, TArgs> {
  /** RNG profiles with probabilities for tier determination */
  rngProfiles: RNGProfile[];

  /** Number of random numbers needed for calculation */
  randomNumberCount: number;

  /** Map tier/position to difficulty level */
  tierToDifficulty: (
    tier: number,
    args: TArgs,
    randomNumbers: number[],
  ) => TDifficulty;

  /** Maximum tier value (e.g., 8 for positions 1-8) */
  maxTier?: number;
}

/**
 * Generic base class for RNG-based difficulty calculation
 * Provides reusable logic for any game type
 */
export class BaseRNGCalculator<TDifficulty, TArgs> {
  constructor(private config: RNGCalculationConfig<TDifficulty, TArgs>) {}

  /**
   * Calculate difficulty using provably fair random numbers
   * @param randomNumbers - Array of provably fair random numbers (0 to 1)
   * @param args - Game-specific difficulty arguments
   * @returns Calculated difficulty level
   */
  calculate(randomNumbers: number[], args: TArgs): TDifficulty {
    if (randomNumbers.length < this.config.randomNumberCount) {
      throw new Error(
        `Expected at least ${this.config.randomNumberCount} random numbers, got ${randomNumbers.length}`,
      );
    }

    const tier = this.calculateTier(randomNumbers[0]);
    return this.config.tierToDifficulty(tier, args, randomNumbers);
  }

  /**
   * Calculate tier based on RNG profiles and first random number
   * @param randomNumber - Provably fair random number (0 to 1)
   * @returns Tier value
   */
  private calculateTier(randomNumber: number): number {
    const profiles = this.config.rngProfiles;
    let cumulativeProbability = 0;

    // Check each profile tier
    for (let i = 0; i < profiles.length; i++) {
      cumulativeProbability += profiles[i].probability;
      if (randomNumber < cumulativeProbability) {
        return i + 1; // Tiers are 1-indexed
      }
    }

    // If beyond all defined tiers, return max tier or default
    return this.config.maxTier || profiles.length + 1;
  }

  /**
   * Calculate tier with offset for positions beyond defined profiles
   * Useful for games with many possible finish positions
   * @param randomNumbers - Array with at least 2 random numbers
   * @param offsetRange - Range for random offset (e.g., 5 for positions 4-8)
   * @returns Tier value with offset applied
   */
  calculateTierWithOffset(
    randomNumbers: number[],
    offsetRange: number,
  ): number {
    const baseTier = this.calculateTier(randomNumbers[0]);
    const profiles = this.config.rngProfiles;

    // If within defined tiers, return as-is
    if (baseTier <= profiles.length) {
      return baseTier;
    }

    // Apply offset using second random number
    const offset = Math.floor(randomNumbers[1] * offsetRange);
    return profiles.length + 1 + offset;
  }

  /**
   * Helper: Check if player has no podium finishes
   */
  static hasNoPodiumFinishes(
    firstPlaces: number,
    secondPlaces: number,
    thirdPlaces: number,
  ): boolean {
    return firstPlaces === 0 && secondPlaces === 0 && thirdPlaces === 0;
  }

  /**
   * Helper: Check if player is new (no games played)
   */
  static isNewPlayer(previousGamesCount: number): boolean {
    return previousGamesCount === 0;
  }
}
