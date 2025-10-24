import { PrizePool as PrizePoolEntity } from '@wtfstudios/db-client-league-management';
import { PrizePool } from '../../domain/entities/prize-pool.entity';

export class PrizePoolMapper {
  static toDto(entity: PrizePoolEntity): PrizePool {
    return new PrizePool({
      id: entity.id,
      merchantId: entity.merchant_id,
      gameId: entity.game_id,
      prizeValue: entity.prize_value.toNumber(),
      currencyCode: entity.currency_code,
      seedMultiplier: entity.seed_multiplier.toNumber(),
    });
  }
}
