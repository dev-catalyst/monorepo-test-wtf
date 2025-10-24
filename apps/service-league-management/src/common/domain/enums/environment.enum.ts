/**
 * Whether to use legacy RNG algorithm for game difficulty calculation
 * Set via USE_LEGACY_RNG environment variable
 */
export const useLegacyRng = process.env.USE_LEGACY_RNG === 'true';

/**
 * Game result encryption key
 * Used for decrypting game results from clients
 */
export const gameResultEncryptionKey =
  process.env.GAME_RESULT_ENCRYPTION_KEY || '';

/**
 * Regular prize multiplier
 * Used in prize calculation
 */
export const regularPrizeMultiplier =
  process.env.REGULAR_PRIZE_MULTIPLIER === undefined
    ? 0.5
    : parseFloat(process.env.REGULAR_PRIZE_MULTIPLIER);

/**
 * Minimum jackpot value to be eligible for jackpot win
 */
export const minJackpot =
  process.env.MIN_JACKPOT === undefined
    ? 100
    : parseFloat(process.env.MIN_JACKPOT);

/**
 * Maximum jackpot value
 */
export const maxJackpot =
  process.env.MAX_JACKPOT === undefined
    ? 1000
    : parseFloat(process.env.MAX_JACKPOT);

/**
 * Minimum jackpot win probability
 */
export const minJackpotProbability =
  process.env.MIN_JACKPOT_PROBABILITY === undefined
    ? 0.1
    : parseFloat(process.env.MIN_JACKPOT_PROBABILITY);
