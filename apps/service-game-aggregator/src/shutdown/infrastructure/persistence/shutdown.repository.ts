import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IShutdownRepository } from '../../application/boundaries/shutdown-repository.interface';
import { ShutdownHistoryFilters } from '../../domain/dtos/shutdown-history-filters.dto';
import { Shutdown } from '../../domain/entities/shutdown.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { ShutdownMapper } from './shutdown.mapper';

@Injectable({ scope: Scope.REQUEST })
export class ShutdownRepository
  extends PrismaRepository<'shutdowns'>
  implements IShutdownRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'shutdowns');
  }

  async create(args: Shutdown): Promise<Shutdown> {
    const data = ShutdownMapper.toCreateEntity(args);

    const shutdown = await this.repositoryTx.create({
      data,
    });

    return ShutdownMapper.toDto(shutdown);
  }

  async findActive(
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
  ): Promise<Shutdown | null> {
    const shutdown = await this.repositoryTx.findFirst({
      where: {
        level,
        game_id: gameId && gameId.trim() !== '' ? gameId : null,
        merchant_id: merchantId && merchantId.trim() !== '' ? merchantId : null,
        is_active: true,
      },
    });

    if (!shutdown) {
      return null;
    }

    return ShutdownMapper.toDto(shutdown);
  }

  async findAllActive(): Promise<Shutdown[]> {
    const shutdowns = await this.repositoryTx.findMany({
      where: {
        is_active: true,
      },
    });

    return shutdowns.map((shutdown) => ShutdownMapper.toDto(shutdown));
  }

  async lift(id: string): Promise<Shutdown> {
    const shutdown = await this.repositoryTx.update({
      where: { id },
      data: {
        is_active: false,
      },
    });

    return ShutdownMapper.toDto(shutdown);
  }

  async findHistory(filters: ShutdownHistoryFilters): Promise<Shutdown[]> {
    const where: any = {};

    if (filters.level !== undefined) {
      where.level = filters.level;
    }

    if (filters.gameId !== undefined) {
      where.game_id = filters.gameId;
    }

    if (filters.merchantId !== undefined) {
      where.merchant_id = filters.merchantId;
    }

    if (filters.isActive !== undefined) {
      where.is_active = filters.isActive;
    }

    // if (filters.startDate || filters.endDate) {
    //   where.initiated_at = {};
    //   if (filters.startDate) {
    //     where.initiated_at.gte = filters.startDate;
    //   }
    //   if (filters.endDate) {
    //     where.initiated_at.lte = filters.endDate;
    //   }
    // }

    const shutdowns = await this.repositoryTx.findMany({
      where,
      orderBy: {
        updated_at: 'desc',
      },
    });

    return shutdowns.map((shutdown) => ShutdownMapper.toDto(shutdown));
  }
}
