import {
  GameRound as GameRoundEntity,
  Prisma,
} from '@wtfstudios/db-client-league-management';

import { GameRound } from '../../domain/entities/game-round.entity';
import { GameRoundStatus } from '../../domain/enums/game-round.enum';

import GameRoundWhereInput = Prisma.GameRoundWhereInput;

export class GameRoundMapper {
  static toDto(entity: GameRoundEntity): GameRound {
    const {
      id,
      game_id,
      merchant_id,
      session_id,
      player_id,
      status,
      bet_amount,
      win_amount,
      prize_pool_seed,
      jackpot_pool_seed,
      jackpot_amount,
      rng_meta,
      result_meta,
    } = entity;
    return new GameRound({
      gameRoundId: id,
      gameId: game_id,
      merchantId: merchant_id,
      sessionId: session_id,
      playerId: player_id,
      status: status as GameRoundStatus,
      betAmount: bet_amount.toNumber(),
      winAmount: win_amount.toNumber(),
      prizePoolSeed: prize_pool_seed.toNumber(),
      jackpotPoolSeed: jackpot_pool_seed.toNumber(),
      jackpotAmount: jackpot_amount.toNumber(),
      rngMeta: rng_meta as object,
      resultMeta: result_meta as object,
    });
  }

  static toWhereEntity(dto: Partial<GameRound>): GameRoundWhereInput {
    const {
      gameRoundId,
      gameId,
      merchantId,
      sessionId,
      playerId,
      status,
      betAmount,
      winAmount,
      prizePoolSeed,
      jackpotPoolSeed,
      jackpotAmount,
      rngMeta,
      resultMeta,
    } = dto;

    return {
      ...(gameRoundId && { id: gameRoundId }),
      ...(gameId && { game_id: gameId }),
      ...(merchantId && { merchant_id: merchantId }),
      ...(sessionId && { session_id: sessionId }),
      ...(playerId && { player_id: playerId }),
      ...(status !== undefined && { status: status }),
      ...(betAmount !== undefined && { bet_amount: betAmount }),
      ...(winAmount !== undefined && { win_amount: winAmount }),
      ...(prizePoolSeed !== undefined && { prize_pool_seed: prizePoolSeed }),
      ...(jackpotPoolSeed !== undefined && {
        jackpot_pool_seed: jackpotPoolSeed,
      }),
      ...(jackpotAmount !== undefined && { jackpot_amount: jackpotAmount }),
      ...(rngMeta !== undefined && { rng_meta: rngMeta }),
      ...(resultMeta !== undefined && { result_meta: resultMeta }),
    };
  }

  static toCreateEntity(dto: GameRound): Prisma.GameRoundCreateInput {
    const {
      gameId,
      merchantId,
      sessionId,
      playerId,
      status,
      betAmount,
      winAmount,
      prizePoolSeed,
      jackpotPoolSeed,
      jackpotAmount,
      rngMeta,
      resultMeta,
      gameRoundId,
    } = dto;

    return {
      id: gameRoundId,
      game_id: gameId,
      merchant_id: merchantId,
      session_id: sessionId,
      player_id: playerId,
      status: status,
      bet_amount: betAmount,
      win_amount: winAmount,
      prize_pool_seed: prizePoolSeed,
      jackpot_pool_seed: jackpotPoolSeed,
      jackpot_amount: jackpotAmount,
      rng_meta: rngMeta as Prisma.JsonObject,
      result_meta: resultMeta as Prisma.JsonObject,
    };
  }
}
