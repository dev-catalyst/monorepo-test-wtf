import { PrizePool } from '../../domain/entities/prize-pool.entity';

export interface IPrizePoolRepository {
  /**
   * Find prize pool by merchant and game ID
   */
  findByMerchantAndGame(
    merchantId: string,
    gameId: string,
  ): Promise<PrizePool | null>;

  /**
   * Increment prize pool value based on bet amount
   * Returns the seed amount that was added
   */
  incrementPool(
    merchantId: string,
    gameId: string,
    betAmount: number,
  ): Promise<number | undefined>;
}
