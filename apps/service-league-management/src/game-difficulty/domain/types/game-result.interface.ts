/**
 * WTC (Win The Cup) Game Result
 */
export interface WTCGameResult {
  gamesCount: number;
  firstPlaces: number;
  secondPlaces: number;
  thirdPlaces: number;
  position?: number;
  payout?: number;
}

/**
 * STG (Shoot The Goal) Game Result
 */
export interface STGGameResult {
  gamesCount: number;
  firstPlaces: number;
  secondPlaces: number;
  thirdPlaces: number;
  gamesWon?: number;
  gameAccuracy?: number;
  rank?: number;
  payout?: number;
}

/**
 * Generic Game Result
 */
export type GameResult = WTCGameResult | STGGameResult;
