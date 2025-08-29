import { Game as GameEntity } from '@prisma/client';

import { Game } from '../../domain/entities/game.entity';

export class GameMapper {
  static toDto(entity: GameEntity): Game {
    const { id, name, image, type, currencies } = entity;
    return new Game(id, name, image, type, currencies);
  }
}
