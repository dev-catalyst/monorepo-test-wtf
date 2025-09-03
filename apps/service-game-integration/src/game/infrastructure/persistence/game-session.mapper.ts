import { GameSession as GameSessionEntity, Prisma } from '@prisma/client';

import { Currency } from '../../../common/domain/enums/currency.enum';
import { Language } from '../../../common/domain/enums/language.enum';
import { GameSession } from '../../domain/entities/game-session.entity';

import GameSessionCreateInput = Prisma.GameSessionCreateInput;
import GameSessionWhereInput = Prisma.GameSessionWhereInput;

export class GameSessionMapper {
  static toDto(entity: GameSessionEntity): GameSession {
    const {
      id,
      merchant_id,
      game_id,
      player_id,
      currency,
      session_id,
      return_url,
      language,
      is_demo,
    } = entity;
    return new GameSession(
      id,
      merchant_id,
      game_id,
      player_id,
      currency as Currency,
      session_id,
      return_url,
      language as Language,
      is_demo,
    );
  }

  static toEntity(
    dto: GameSession,
  ): GameSessionCreateInput | GameSessionWhereInput {
    const {
      id,
      merchant_id,
      game_id,
      player_id,
      currency,
      session_id,
      return_url,
      language,
      is_demo,
      status,
    } = dto;

    return {
      ...(id && { id }),
      merchant: {
        connect: { id: merchant_id },
      },
      game: {
        connect: { id: game_id },
      },
      player_id,
      currency,
      session_id,
      return_url,
      language,
      is_demo,
      status,
    };
  }
}
