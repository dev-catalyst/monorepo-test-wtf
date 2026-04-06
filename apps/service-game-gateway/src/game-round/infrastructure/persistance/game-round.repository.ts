import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IGameRoundRepository } from '../../application/boundaries/game-round-repository.interface';
import { GameRound } from '../../domain/entities/game-round.entity';
import { GameRoundMapper } from './game-round.mapper';

@Injectable({ scope: Scope.REQUEST })
export class GameRoundRepository
  extends PrismaRepository<'gameRound'>
  implements IGameRoundRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'gameRound');
  }

  async create(args: GameRound): Promise<GameRound> {
    const data = GameRoundMapper.toCreateEntity(args);

    const gameRound = await this.repositoryTx.create({
      data,
    });

    return GameRoundMapper.toDto(gameRound);
  }

  async get(args: Partial<GameRound>): Promise<GameRound | null> {
    const where = GameRoundMapper.toWhereEntity(args);

    const gameRound = await this.repositoryTx.findFirst({
      where,
    });

    if (!gameRound) {
      return null;
    }

    return GameRoundMapper.toDto(gameRound);
  }

  async getLatest(args: Partial<GameRound>): Promise<GameRound | null> {
    const where = GameRoundMapper.toWhereEntity(args);

    const gameRound = await this.repositoryTx.findFirst({
      where,
      orderBy: {
        created_at: 'desc',
      },
    });

    if (!gameRound) {
      return null;
    }

    return GameRoundMapper.toDto(gameRound);
  }

  async update(args: Partial<GameRound>): Promise<GameRound> {
    if (!args.gameRoundId) {
      throw new Error('ID is required to update a GameRound');
    }

    const data = GameRoundMapper.toUpdateEntity(args);

    const existing = await this.repositoryTx.findFirstOrThrow({
      where: { id: args.gameRoundId },
      select: { id: true, created_at: true },
    });

    const gameRound = await this.repositoryTx.update({
      where: {
        id_created_at: { id: existing.id, created_at: existing.created_at },
      },
      data,
    });

    return GameRoundMapper.toDto(gameRound);
  }
}
