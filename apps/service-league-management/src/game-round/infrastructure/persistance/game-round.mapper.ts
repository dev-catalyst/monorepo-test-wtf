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
      seed_id,
      server_seed,
      server_seed_hash,
      client_seed,
      nonce,
      result_hash,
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
      seedId: seed_id ?? undefined,
      serverSeed: server_seed ?? undefined,
      serverSeedHash: server_seed_hash ?? undefined,
      clientSeed: client_seed ?? undefined,
      nonce: nonce ?? undefined,
      resultHash: result_hash ?? undefined,
      gameDifficulty: (result_meta as any)?.gameDifficulty ?? {},
      resultMeta: result_meta as object,
    });
  }

  static toWhereEntity(dto: Partial<GameRound>): GameRoundWhereInput {
    const fieldMap: [unknown, string][] = [
      [dto.gameRoundId, 'id'],
      [dto.gameId, 'game_id'],
      [dto.merchantId, 'merchant_id'],
      [dto.sessionId, 'session_id'],
      [dto.playerId, 'player_id'],
      [dto.status, 'status'],
      [dto.betAmount, 'bet_amount'],
      [dto.winAmount, 'win_amount'],
      [dto.prizePoolSeed, 'prize_pool_seed'],
      [dto.jackpotPoolSeed, 'jackpot_pool_seed'],
      [dto.jackpotAmount, 'jackpot_amount'],
      [dto.seedId, 'seed_id'],
      [dto.serverSeed, 'server_seed'],
      [dto.serverSeedHash, 'server_seed_hash'],
      [dto.clientSeed, 'client_seed'],
      [dto.nonce, 'nonce'],
      [dto.resultHash, 'result_hash'],
      [dto.resultMeta, 'result_meta'],
    ];

    const where: Record<string, unknown> = {};
    for (const [value, dbField] of fieldMap) {
      if (
        value !== undefined &&
        value !== null &&
        !(typeof value === 'string' && value.length === 0)
      ) {
        where[dbField] = value;
      }
    }
    return where as GameRoundWhereInput;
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
      seedId,
      serverSeed,
      serverSeedHash,
      clientSeed,
      nonce,
      resultHash,
      gameDifficulty,
      resultMeta,
      gameRoundId,
    } = dto;

    // Merge gameDifficulty into result_meta
    const mergedResultMeta = {
      ...(resultMeta as any),
      gameDifficulty,
    };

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
      seed_id: seedId,
      server_seed: serverSeed,
      server_seed_hash: serverSeedHash,
      client_seed: clientSeed,
      nonce: nonce,
      result_hash: resultHash,
      result_meta: mergedResultMeta as Prisma.JsonObject,
    };
  }
}
