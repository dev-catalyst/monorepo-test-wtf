import { Currency } from '@wtfstudios/common';
import {
  GameRound as GameRoundEntity,
  Prisma,
} from '@wtfstudios/db-client-game-gateway';

import { GameRound } from '../../domain/entities/game-round.entity';
import { GameRoundStatus } from '../../domain/enums/game-round.enum';

import GameRoundWhereInput = Prisma.GameRoundWhereInput;
import GameRoundCreateInput = Prisma.GameRoundCreateInput;
import GameRoundUpdateInput = Prisma.GameRoundUpdateInput;

export class GameRoundMapper {
  static toDto(entity: GameRoundEntity): GameRound {
    const {
      id,
      currency,
      game_id,
      merchant_id,
      player_id,
      session_id,
      status,
      bet_amount,
      win_amount,
      is_round_closed,
    } = entity;
    return new GameRound({
      gameRoundId: id,
      currency: currency as Currency,
      gameId: game_id,
      merchantId: merchant_id,
      playerId: player_id,
      sessionId: session_id,
      status: status as GameRoundStatus,
      betAmount: bet_amount.toNumber(),
      winAmount: win_amount.toNumber(),
      isRoundClosed: is_round_closed,
    });
  }

  static toWhereEntity(dto: Partial<GameRound>): GameRoundWhereInput {
    const {
      gameRoundId,
      currency,
      gameId,
      merchantId,
      playerId,
      sessionId,
      status,
      betAmount,
      winAmount,
      isRoundClosed,
    } = dto;

    return {
      ...(gameRoundId && { id: gameRoundId }),
      ...(currency && { currency: currency }),
      ...(gameId && { game_id: gameId }),
      ...(merchantId && { merchant_id: merchantId }),
      ...(playerId && { player_id: playerId }),
      ...(sessionId && { session_id: sessionId }),
      ...(status && { status: status }),
      ...(betAmount !== undefined && { bet_amount: betAmount }),
      ...(winAmount !== undefined && { win_amount: winAmount }),
      ...(isRoundClosed !== undefined && { is_round_closed: isRoundClosed }),
    };
  }

  static toCreateEntity(dto: GameRound): GameRoundCreateInput {
    const {
      gameRoundId,
      currency,
      gameId,
      merchantId,
      playerId,
      sessionId,
      status,
      betAmount,
      winAmount,
      isRoundClosed,
    } = dto;

    return {
      id: gameRoundId,
      currency: currency,
      game_id: gameId,
      merchant_id: merchantId,
      player_id: playerId,
      session_id: sessionId,
      status: status,
      bet_amount: betAmount,
      win_amount: winAmount,
      is_round_closed: isRoundClosed,
    };
  }

  static toUpdateEntity(dto: Partial<GameRound>): GameRoundUpdateInput {
    const {
      currency,
      gameId,
      merchantId,
      playerId,
      sessionId,
      status,
      betAmount,
      winAmount,
      isRoundClosed,
    } = dto;

    return {
      ...(currency && { currency: currency }),
      ...(gameId && { game_id: gameId }),
      ...(merchantId && { merchant_id: merchantId }),
      ...(playerId && { player_id: playerId }),
      ...(sessionId && { session_id: sessionId }),
      ...(status && { status: status }),
      ...(betAmount !== undefined && { bet_amount: betAmount }),
      ...(winAmount !== undefined && { win_amount: winAmount }),
      ...(isRoundClosed !== undefined && { is_round_closed: isRoundClosed }),
    };
  }
}
