import {
  LiveLeagueRound as LiveLeagueRoundModel,
  Prisma,
} from '@wtfstudios/db-client-league-management';

import { LiveLeagueRoundEntity } from '../../domain/entities/live-league-round.entity';
import { LiveLeagueRoundStatus } from '../../domain/enums/live-league-round-status.enum';

import LiveLeagueRoundWhereInput = Prisma.LiveLeagueRoundWhereInput;

export class LiveLeagueRoundMapper {
  static toDto(entity: LiveLeagueRoundModel): LiveLeagueRoundEntity {
    const {
      id,
      game_round_id,
      merchant_id,
      game_id,
      session_id,
      player_id,
      bet_amount,
      race_id,
      selected_option_id,
      game_slug,
      created_at,
      updated_at,
    } = entity;

    return new LiveLeagueRoundEntity({
      id,
      gameRoundId: game_round_id,
      merchantId: merchant_id,
      gameId: game_id,
      sessionId: session_id,
      playerId: player_id,
      betAmount: bet_amount?.toNumber?.() ?? 0,
      raceId: race_id,
      selectedOptionId: selected_option_id,
      gameSlug: game_slug,
      createdAt: created_at,
      updatedAt: updated_at,
    });
  }

  static toWhereEntity(
    dto: Partial<LiveLeagueRoundEntity>,
  ): LiveLeagueRoundWhereInput {
    const {
      id,
      gameRoundId,
      merchantId,
      gameId,
      sessionId,
      playerId,
      betAmount,
      raceId,
      selectedOptionId,
      gameSlug,
    } = dto;

    return {
      ...(id && { id }),
      ...(gameRoundId && { game_round_id: gameRoundId }),
      ...(merchantId && { merchant_id: merchantId }),
      ...(gameId && { game_id: gameId }),
      ...(sessionId && { session_id: sessionId }),
      ...(playerId && { player_id: playerId }),
      ...(betAmount !== undefined && { bet_amount: betAmount }),
      ...(raceId && { race_id: raceId }),
      ...(selectedOptionId !== undefined && {
        selected_option_id: selectedOptionId,
      }),
      ...(gameSlug && { game_slug: gameSlug }),
    };
  }

  static toCreateEntity(
    dto: LiveLeagueRoundEntity,
  ): Prisma.LiveLeagueRoundCreateInput {
    const {
      gameRoundId,
      merchantId,
      gameId,
      sessionId,
      playerId,
      betAmount,
      raceId,
      selectedOptionId,
      gameSlug,
    } = dto;

    return {
      game_round_id: gameRoundId,
      merchant_id: merchantId,
      game_id: gameId,
      session_id: sessionId,
      player_id: playerId,
      status: LiveLeagueRoundStatus.ACTIVE,
      bet_amount: new Prisma.Decimal(betAmount),
      race_id: raceId,
      selected_option_id: selectedOptionId,
      game_slug: gameSlug,
    };
  }
}
