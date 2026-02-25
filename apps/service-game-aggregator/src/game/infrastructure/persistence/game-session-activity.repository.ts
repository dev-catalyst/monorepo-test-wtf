import { Injectable, Scope } from '@nestjs/common';

import { PaginationQueryInput } from '../../../common/application/query.interface';
import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import { type IGameSessionActivityRepository } from '../../application/boundaries/game-session-activity-repository.interface';
import { GameSessionActivity } from '../../domain/entities/game-session-activity.entity';
import { GameSessionActivityMapper } from './game-session-activity.mapper';

@Injectable({ scope: Scope.REQUEST })
export class GameSessionActivityRepository
  extends PrismaRepository<'gameSessionActivity'>
  implements IGameSessionActivityRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'gameSessionActivity');
  }

  async create(args: GameSessionActivity): Promise<GameSessionActivity> {
    const data = GameSessionActivityMapper.toCreateEntity(args);

    const gameSessionActivity = await this.repositoryTx.create({
      data,
    });

    return GameSessionActivityMapper.toDto(gameSessionActivity);
  }

  async list(
    pagination: PaginationQueryInput<GameSessionActivity>,
  ): Promise<GameSessionActivity[]> {
    const { page = 1, pageSize = 50, options } = pagination;
    const where = GameSessionActivityMapper.toWhereEntity(options || {});

    const response = await this.repositoryTx.findMany({
      skip: (page - 1) * pageSize,
      take: pageSize,
      where,
    });

    return response.map((activity) =>
      GameSessionActivityMapper.toDto(activity),
    );
  }

  async count(
    pagination: PaginationQueryInput<GameSessionActivity>,
  ): Promise<number> {
    const { options } = pagination;
    const where = GameSessionActivityMapper.toWhereEntity(options || {});

    return this.repositoryTx.count({
      where,
    });
  }
}
