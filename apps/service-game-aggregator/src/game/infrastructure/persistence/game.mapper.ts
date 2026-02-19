import { Currency } from '@wtfstudios/common';
import { Game as GameEntity, Prisma } from '@wtfstudios/db-client-aggregator';

import { Game } from '../../domain/entities/game.entity';

import GameWhereInput = Prisma.GameWhereInput;

export class GameMapper {
  static toDto(entity: GameEntity): Game {
    const { id, name, image, type, is_encrypted, url, currencies } = entity;
    return new Game({
      gameId: id,
      name,
      image,
      type,
      isEncrypted: is_encrypted,
      url: url ?? undefined,
      currencies: currencies as Currency[],
    });
  }

  static toWhereEntity(dto: Partial<Game>): GameWhereInput {
    const { gameId, name, image, type } = dto;

    return {
      ...(gameId && { id: gameId }),
      ...(name && { name }),
      ...(image && { image }),
      ...(type && { type }),
    };
  }
}
