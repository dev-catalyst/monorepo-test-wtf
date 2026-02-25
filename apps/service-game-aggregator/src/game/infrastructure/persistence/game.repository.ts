import { Injectable, Scope } from '@nestjs/common';

import { PaginationQueryInput } from '../../../common/application/query.interface';
import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import { IGameRepository } from '../../application/boundaries/game-repository.interface';
import { Game } from '../../domain/entities/game.entity';
import { GameMapper } from './game.mapper';

@Injectable({ scope: Scope.REQUEST })
export class GameRepository
  extends PrismaRepository<'game'>
  implements IGameRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'game');
  }

  async get(args: Partial<Game>): Promise<Game | null> {
    const where = GameMapper.toWhereEntity(args);

    const game = await this.repositoryTx.findFirst({
      where,
    });

    if (!game) {
      return null;
    }

    return GameMapper.toDto(game);
  }

  async list(pagination: PaginationQueryInput): Promise<Game[]> {
    const { page = 1, pageSize = 50 } = pagination;
    const response = await this.repositoryTx.findMany({
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return response.map((game) => GameMapper.toDto(game));
  }

  async count(pagination: PaginationQueryInput): Promise<number> {
    const { page = 1, pageSize = 50 } = pagination;
    return this.repository.count({
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }
}
