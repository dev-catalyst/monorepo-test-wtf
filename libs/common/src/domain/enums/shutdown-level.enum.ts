export enum ShutdownLevel {
  SYSTEM = 'SYSTEM', // All games, all merchants
  GAME = 'GAME', // Specific game, all merchants
  MERCHANT = 'MERCHANT', // All games for specific merchant
  GAME_MERCHANT = 'GAME_MERCHANT', // Specific game + merchant combo
}
