import {
  JackpotPool as JackpotPoolEntity,
  Prisma,
} from '@wtfstudios/db-client-league-management';

import { JackpotPool } from '../../domain/entities/jackpot-pool.entity';

import JackpotPoolWhereInput = Prisma.JackpotPoolWhereInput;

export class JackpotPoolMapper {
  static toDto(entity: JackpotPoolEntity): JackpotPool {
    return new JackpotPool({
      jackpotPoolId: entity.id,
      merchantId: entity.merchant_id,
      gameId: entity.game_id,
      balance: entity.balance ? entity.balance.toNumber() : 0,
      maxValue: entity.max_value ? entity.max_value.toNumber() : 0,
      reservedValue: entity.reserved_value
        ? entity.reserved_value.toNumber()
        : 0,
      seedMultiplier: entity.seed_multiplier
        ? entity.seed_multiplier.toNumber()
        : 0,
      isActive: entity.is_active,
    });
  }

  static toWhereEntity(dto: Partial<JackpotPool>): JackpotPoolWhereInput {
    const { jackpotPoolId, merchantId, gameId, isActive } = dto;

    return {
      ...(jackpotPoolId && { id: jackpotPoolId }),
      ...(merchantId && { merchant_id: merchantId }),
      ...(gameId && { game_id: gameId }),
      ...(isActive !== undefined && { is_active: isActive }),
    };
  }
}
