import { Game as GameEntity, Prisma } from '@prisma/client';

import { Game } from '../../domain/entities/game.entity';

import GameWhereInput = Prisma.GameWhereInput;

export class GameMapper {
  static toDto(entity: GameEntity): Game {
    const { id, name, image, type, currencies } = entity;
    return new Game(id, name, image, type, currencies);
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
