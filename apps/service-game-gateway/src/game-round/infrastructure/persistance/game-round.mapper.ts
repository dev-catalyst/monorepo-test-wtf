import { Currency } from '@wtfstudios/common';
import {
  GameRound as GameRoundEntity,
  Prisma,
} from '@wtfstudios/db-client-game-gateway';
import { GameRoundStatus } from '@wtfstudios/game-client';

import { GameRound } from '../../domain/entities/game-round.entity';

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
      current_step,
      event_type,
      risk_level,
      seed_id,
      seed_nonce,
      result_hash,
      created_at,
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
      currentStep: current_step,
      eventType: event_type,
      riskLevel: risk_level,
      seedId: seed_id,
      seedNonce: seed_nonce,
      resultHash: result_hash,
      createdAt: created_at,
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
      seedId,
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
      ...(seedId && { seed_id: seedId }),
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
      currentStep,
      eventType,
      riskLevel,
      seedId,
      seedNonce,
      resultHash,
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
      current_step: currentStep,
      ...(eventType && { event_type: eventType }),
      ...(riskLevel && { risk_level: riskLevel }),
      ...(seedId && { seed: { connect: { id: seedId } } }),
      ...(seedNonce !== undefined &&
        seedNonce !== null && { seed_nonce: seedNonce }),
      ...(resultHash && { result_hash: resultHash }),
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
      currentStep,
      eventType,
      riskLevel,
      seedId,
      seedNonce,
      resultHash,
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
      ...(currentStep !== undefined && { current_step: currentStep }),
      ...(eventType && { event_type: eventType }),
      ...(riskLevel && { risk_level: riskLevel }),
      ...(seedId && { seed: { connect: { id: seedId } } }),
      ...(seedNonce !== undefined &&
        seedNonce !== null && { seed_nonce: seedNonce }),
      ...(resultHash && { result_hash: resultHash }),
    };
  }
}
