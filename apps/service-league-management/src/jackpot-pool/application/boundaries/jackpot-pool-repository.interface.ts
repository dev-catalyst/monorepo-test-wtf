import { JackpotPool } from '../../domain/entities/jackpot-pool.entity';

export interface IJackpotPoolRepository {
  get(args: Partial<JackpotPool>): Promise<JackpotPool | null>;

  // /**
  //  * Find jackpot pool by merchant and game ID
  //  */
  // findByMerchantAndGame(
  //   merchantId: string,
  //   gameId: string,
  // ): Promise<JackpotPool | null>;
  //
  // /**
  //  * Increment jackpot pool value based on bet amount
  //  * Returns the seed amount that was added
  //  */
  // incrementPool(
  //   merchantId: string,
  //   gameId: string,
  //   betAmount: number,
  // ): Promise<number | undefined>;
}
