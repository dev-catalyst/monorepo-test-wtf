import { Injectable } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { IGameSessionRepository } from '../../application/boundaries/game-session-repository.interface';
import { GameSession } from '../../domain/entities/game-session.entity';
import { GameSessionMapper } from './game-session.mapper';

@Injectable()
export class GameSessionRepository
  extends PrismaRepository<'gameSession'>
  implements IGameSessionRepository
{
  constructor(protected readonly _client: DatabaseClient) {
    super(_client, 'gameSession');
  }

  async get(args: Partial<GameSession>): Promise<GameSession | null> {
    const where = GameSessionMapper.toWhereEntity(args);

    const gameSession = await this._client.gameSession.findFirst({
      where,
    });

    if (!gameSession) {
      return null;
    }

    return GameSessionMapper.toDto(gameSession);
  }

  async create(args: GameSession): Promise<GameSession> {
    const data = GameSessionMapper.toCreateEntity(args);

    const gameSession = await this._client.gameSession.create({
      data,
    });

    return GameSessionMapper.toDto(gameSession);
  }
}
