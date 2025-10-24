import { JackpotPool as JackpotPoolEntity } from '@wtfstudios/db-client-league-management';
import { JackpotPool } from '../../domain/entities/jackpot-pool.entity';

export class JackpotPoolMapper {
  static toDto(entity: JackpotPoolEntity): JackpotPool {
    return new JackpotPool({
      id: entity.id,
      merchantId: entity.merchant_id,
      gameId: entity.game_id,
      jackpotValue: entity.jackpot_value.toNumber(),
      currencyCode: entity.currency_code,
      seedMultiplier: entity.seed_multiplier.toNumber(),
    });
  }
}
