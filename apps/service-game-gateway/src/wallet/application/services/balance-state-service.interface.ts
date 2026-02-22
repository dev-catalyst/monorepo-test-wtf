export interface IBalanceStateService {
  /**
   * Get cached balance for a player. Returns null on cache miss or Redis failure.
   * This is for display purposes only — never use for bet validation.
   */
  getBalance(
    playerId: string,
    merchantId: string,
    currency: string,
  ): Promise<number | null>;

  /**
   * Cache a balance value after a successful aggregator response.
   * Silently fails if Redis is unavailable.
   */
  setBalance(
    playerId: string,
    merchantId: string,
    currency: string,
    balance: number,
  ): Promise<void>;

  /**
   * Invalidate cached balance (e.g. on session close).
   * Silently fails if Redis is unavailable.
   */
  invalidate(
    playerId: string,
    merchantId: string,
    currency: string,
  ): Promise<void>;
}
