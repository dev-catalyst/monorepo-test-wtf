import { Injectable, Scope } from '@nestjs/common';

import {
  Prisma,
  ShutdownAffectedTransactions,
} from '@wtfstudios/db-client-aggregator';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IShutdownAffectedTransactionRepository } from '../../application/boundaries/shutdown-affected-transaction-repository.interface';

@Injectable({ scope: Scope.REQUEST })
export class ShutdownAffectedTransactionRepository
  extends PrismaRepository<'shutdownAffectedTransactions'>
  implements IShutdownAffectedTransactionRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'shutdownAffectedTransactions');
  }

  async create(data: {
    shutdown_id: string;
    transaction_id: string;
    round_id?: string;
    player_id: string;
    merchant_id: string;
    session_id: string;
    action: string;
    amount: string | number; // Use string for precise decimal values to avoid JS number precision loss
    currency: string;
    status: string;
    details?: Record<string, unknown>;
  }): Promise<ShutdownAffectedTransactions> {
    return await this.repositoryTx.create({
      data: {
        ...data,
        details: data.details as Prisma.InputJsonValue,
      },
    });
  }

  async findByShutdownId(
    shutdownId: string,
  ): Promise<ShutdownAffectedTransactions[]> {
    return await this.repositoryTx.findMany({
      where: {
        shutdown_id: shutdownId,
      },
      orderBy: {
        created_at: 'asc',
      },
    });
  }
}
