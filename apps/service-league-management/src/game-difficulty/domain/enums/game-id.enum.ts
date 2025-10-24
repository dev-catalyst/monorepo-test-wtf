/**
 * Game ID Enum
 * Represents the supported game types
 */
export enum GameID {
  WTC = 1, // Win The Cup
  STG = 2, // Shoot The Goal
}

/**
 * Convert game ID string to MiniGame ID enum
 */
export function toMiniGameID(gameId: string): GameID | null {
  const id = parseInt(gameId, 10);
  if (id === GameID.WTC || id === GameID.STG) {
    return id as GameID;
  }
  return null;
}
