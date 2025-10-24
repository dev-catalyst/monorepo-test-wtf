/**
 * Parameters for calculating game difficulty
 */
export interface DifficultyCalculationParams {
  previousGamesCount: number;
  firstPlaces: number;
  secondPlaces: number;
  thirdPlaces: number;
  regularWalletBalance: number;
  betAmount: number;
}

/**
 * Game difficulty metadata result
 */
export interface GameDifficultyMetadata {
  [key: string]: any; // Flexible structure for different game types
}
