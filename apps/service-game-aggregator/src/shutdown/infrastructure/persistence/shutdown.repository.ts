import { Injectable, Scope } from '@nestjs/common';

import type { Prisma } from '@wtfstudios/db-client-aggregator';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IShutdownRepository } from '../../application/boundaries/shutdown-repository.interface';
import { CreateShutdownDto } from '../../domain/dtos/create-shutdown.dto';
import { ShutdownHistoryFilters } from '../../domain/dtos/shutdown-history-filters.dto';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { ShutdownMapper } from './shutdown.mapper';

@Injectable({ scope: Scope.REQUEST })
export class ShutdownRepository
  extends PrismaRepository<'shutdownStates'>
  implements IShutdownRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'shutdownStates');
  }

  async create(data: CreateShutdownDto): Promise<ShutdownState> {
    const shutdown = await this.repositoryTx.create({
      data: {
        level: data.level,
        game_id: data.gameId && data.gameId.trim() !== '' ? data.gameId : null,
        merchant_id:
          data.merchantId && data.merchantId.trim() !== ''
            ? data.merchantId
            : null,
        reason: data.reason,
        initiated_by: data.initiatedBy,
        metadata: (data.metadata as Prisma.InputJsonValue) ?? undefined,
      },
    });

    return ShutdownMapper.toDto(shutdown);
  }

  async findActive(
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
  ): Promise<ShutdownState | null> {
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

  async findAllActive(): Promise<ShutdownState[]> {
    const shutdowns = await this.repositoryTx.findMany({
      where: {
        is_active: true,
      },
    });

    return shutdowns.map((shutdown) => ShutdownMapper.toDto(shutdown));
  }

  async lift(id: string, liftedBy: string): Promise<ShutdownState> {
    const shutdown = await this.repositoryTx.update({
      where: { id },
      data: {
        is_active: false,
        lifted_at: new Date(),
        lifted_by: liftedBy,
      },
    });

    return ShutdownMapper.toDto(shutdown);
  }

  async findHistory(filters: ShutdownHistoryFilters): Promise<ShutdownState[]> {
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

    if (filters.startDate || filters.endDate) {
      where.initiated_at = {};
      if (filters.startDate) {
        where.initiated_at.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.initiated_at.lte = filters.endDate;
      }
    }

    const shutdowns = await this.repositoryTx.findMany({
      where,
      orderBy: {
        initiated_at: 'desc',
      },
    });

    return shutdowns.map((shutdown) => ShutdownMapper.toDto(shutdown));
  }
}
