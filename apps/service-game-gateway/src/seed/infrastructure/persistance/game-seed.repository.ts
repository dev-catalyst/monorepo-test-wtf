import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IGameSeedRepository } from '../../application/boundaries/game-seed-repository.interface';
import { GameSeed } from '../../domain/entities/game-seed.entity';
import { GameSeedMapper } from './game-seed.mapper';

@Injectable({ scope: Scope.REQUEST })
export class GameSeedRepository
  extends PrismaRepository<'gameSeed'>
  implements IGameSeedRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'gameSeed');
  }

  async create(args: GameSeed): Promise<GameSeed> {
    const data = GameSeedMapper.toCreateEntity(args);

    const gameSeed = await this.repositoryTx.create({
      data,
    });

    return GameSeedMapper.toDto(gameSeed);
  }

  async findById(id: string): Promise<GameSeed | null> {
    const gameSeed = await this.repositoryTx.findUnique({
      where: { id },
    });

    if (!gameSeed) {
      return null;
    }

    return GameSeedMapper.toDto(gameSeed);
  }

  async findActiveSeed(
    playerId: string,
    merchantId?: string | null,
  ): Promise<GameSeed | null> {
    const gameSeed = await this.repositoryTx.findFirst({
      where: {
        player_id: playerId,
        merchant_id: merchantId ?? null,
        is_active: true,
      },
    });

    if (!gameSeed) {
      return null;
    }

    return GameSeedMapper.toDto(gameSeed);
  }

  async updateClientSeed(id: string, clientSeed: string): Promise<GameSeed> {
    const gameSeed = await this.repositoryTx.update({
      where: { id },
      data: { client_seed: clientSeed },
    });

    return GameSeedMapper.toDto(gameSeed);
  }

  async incrementNonce(id: string, count = 1): Promise<GameSeed> {
    const gameSeed = await this.repositoryTx.update({
      where: { id },
      data: { nonce: { increment: count } },
    });

    return GameSeedMapper.toDto(gameSeed);
  }

  async deactivateAndReveal(id: string): Promise<GameSeed> {
    const gameSeed = await this.repositoryTx.update({
      where: { id },
      data: {
        is_active: false,
        revealed_at: new Date(),
      },
    });

    return GameSeedMapper.toDto(gameSeed);
  }
}
