import { Currency, Language } from '@wtfstudios/common';
import {
  GameSession as GameSessionEntity,
  Prisma,
} from '@wtfstudios/db-client-integration';

import { GameSession } from '../../domain/entities/game-session.entity';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';

import GameSessionCreateInput = Prisma.GameSessionCreateInput;

export class GameSessionMapper {
  static toDto(entity: GameSessionEntity): GameSession {
    const {
      id,
      merchant_id,
      game_id,
      player_id,
      currency,
      external_session_id,
      return_url,
      language,
      is_demo,
      status,
    } = entity;

    return new GameSession({
      gameSessionId: id,
      merchantId: merchant_id,
      gameId: game_id,
      playerId: player_id,
      currency: currency as Currency,
      externalSessionId: external_session_id,
      returnUrl: return_url,
      language: language as Language,
      isDemo: is_demo,
      status: status as GameSessionStatus,
    });
  }

  static toWhereEntity(
    dto: Partial<GameSession>,
  ): Prisma.GameSessionWhereInput {
    const {
      gameSessionId,
      merchantId,
      gameId,
      playerId,
      currency,
      externalSessionId,
      returnUrl,
      language,
      isDemo,
      status,
    } = dto;

    return {
      ...(gameSessionId && { id: gameSessionId }),
      ...(merchantId && { merchant_id: merchantId }),
      ...(gameId && { game_id: gameId }),
      ...(playerId && { player_id: playerId }),
      ...(currency && { currency }),
      ...(externalSessionId && { session_id: externalSessionId }),
      ...(returnUrl && { return_url: returnUrl }),
      ...(language && { language }),
      ...(isDemo !== undefined && { is_demo: isDemo }),
      ...(status && { status }),
    };
  }

  static toCreateEntity(dto: GameSession): GameSessionCreateInput {
    const {
      gameSessionId,
      merchantId,
      gameId,
      playerId,
      currency,
      externalSessionId,
      returnUrl,
      language,
      isDemo,
      status,
    } = dto;

    return {
      ...(gameSessionId && { id: gameSessionId }),
      merchant: {
        connect: { id: merchantId },
      },
      game: {
        connect: { id: gameId },
      },
      player_id: playerId,
      currency,
      external_session_id: externalSessionId,
      return_url: returnUrl,
      language,
      is_demo: isDemo,
      status,
    };
  }
}
