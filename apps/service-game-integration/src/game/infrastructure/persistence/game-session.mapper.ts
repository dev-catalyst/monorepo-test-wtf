import { GameSession as GameSessionEntity, Prisma } from '@prisma/client';

import { Currency } from '../../../common/domain/enums/currency.enum';
import { Language } from '../../../common/domain/enums/language.enum';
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
    return new GameSession(
      id,
      merchant_id,
      game_id,
      player_id,
      currency as Currency,
      external_session_id,
      return_url,
      language as Language,
      is_demo,
      status as GameSessionStatus,
    );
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
