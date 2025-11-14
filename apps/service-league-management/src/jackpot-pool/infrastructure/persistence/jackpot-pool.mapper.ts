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
      balance: entity.balance?.toNumber(),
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
