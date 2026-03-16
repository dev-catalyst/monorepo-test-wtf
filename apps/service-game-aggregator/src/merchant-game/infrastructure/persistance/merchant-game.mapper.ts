import { RiskLevelBetLimits } from '@wtfstudios/common';
import {
  Prisma,
  MerchantGame as PrismaEntity,
} from '@wtfstudios/db-client-aggregator';

import { MerchantGame } from '../../domain/entities/merchant-game.entity';

type WhereInput = Prisma.MerchantGameWhereInput;

export class MerchantGameMapper {
  static toDto(entity: PrismaEntity): MerchantGame {
    return new MerchantGame({
      merchantId: entity.merchant_id,
      gameId: entity.game_id,
      minBet: Number(entity.min_bet),
      maxBet: Number(entity.max_bet),
      betLimits: (entity.bet_limits as RiskLevelBetLimits) ?? undefined,
      isEnabled: entity.is_enabled,
    });
  }

  static toWhere(merchantId: string, gameId: string): WhereInput {
    return {
      merchant_id: merchantId,
      game_id: gameId,
    };
  }

  static toPersistence(config: MerchantGame) {
    return {
      merchant_id: config.merchantId,
      game_id: config.gameId,
      min_bet: config.minBet,
      max_bet: config.maxBet,
      is_enabled: config.isEnabled,
      bet_limits: config.betLimits as Prisma.InputJsonValue | undefined,
    };
  }
}
