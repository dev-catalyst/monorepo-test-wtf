import {
  Prisma,
  PrizePool as PrizePoolEntity,
} from '@wtfstudios/db-client-league-management';

import { PrizePool } from '../../domain/entities/prize-pool.entity';

import PrizePoolWhereInput = Prisma.PrizePoolWhereInput;

export class PrizePoolMapper {
  static toDto(entity: PrizePoolEntity): PrizePool {
    return new PrizePool({
      prizePoolId: entity.id,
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

  static toWhereEntity(dto: Partial<PrizePool>): PrizePoolWhereInput {
    const { prizePoolId, merchantId, gameId, isActive } = dto;

    return {
      ...(prizePoolId && { id: prizePoolId }),
      ...(merchantId && { merchant_id: merchantId }),
      ...(gameId && { game_id: gameId }),
      ...(isActive !== undefined && { is_active: isActive }),
    };
  }
}
