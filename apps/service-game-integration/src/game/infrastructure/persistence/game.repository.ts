import { Injectable } from '@nestjs/common';

import { PaginationQueryInput } from '../../../common/application/query.interface';
import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { IGameRepository } from '../../application/boundaries/game-repository.interface';
import { Game } from '../../domain/entities/game.entity';
import { GameMapper } from './game.mapper';

@Injectable()
export class GameRepository
  extends PrismaRepository<'game'>
  implements IGameRepository
{
  constructor(protected readonly _client: DatabaseClient) {
    super(_client, 'game');
  }

  async get(args: Partial<Game>): Promise<Game | null> {
    const where = GameMapper.toWhereEntity(args);

    const game = await this.repository.findFirst({
      where,
    });

    if (!game) {
      return null;
    }

    return GameMapper.toDto(game);
  }

  async list(pagination: PaginationQueryInput): Promise<Game[]> {
    const response = await this.repository.findMany({
      skip: (pagination.page - 1) * pagination.pageSize,
      take: pagination.pageSize,
    });

    return response.map((game) => GameMapper.toDto(game));
  }

  async count(pagination: PaginationQueryInput): Promise<number> {
    return this.repository.count({
      skip: (pagination.page - 1) * pagination.pageSize,
      take: pagination.pageSize,
    });
  }
}
