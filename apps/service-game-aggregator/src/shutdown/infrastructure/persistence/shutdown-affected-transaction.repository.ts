import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IShutdownAffectedTransactionRepository } from '../../application/boundaries/shutdown-affected-transaction-repository.interface';
import type { ShutdownAffectedTransaction } from '../../domain/entities/shutdown-affected-transaction.entity';
import { ShutdownAffectedTransactionMapper } from './shutdown-affected-transaction.mapper';

@Injectable({ scope: Scope.REQUEST })
export class ShutdownAffectedTransactionRepository
  extends PrismaRepository<'shutdownAffectedTransaction'>
  implements IShutdownAffectedTransactionRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'shutdownAffectedTransaction');
  }

  async create(
    args: ShutdownAffectedTransaction,
  ): Promise<ShutdownAffectedTransaction> {
    const data = ShutdownAffectedTransactionMapper.toCreateEntity(args);
    const result = await this.repositoryTx.create({ data });
    return ShutdownAffectedTransactionMapper.toDto(result);
  }

  async findByShutdownId(
    shutdownId: string,
  ): Promise<ShutdownAffectedTransaction[]> {
    const results = await this.repositoryTx.findMany({
      where: { shutdown_id: shutdownId },
      orderBy: { created_at: 'asc' },
    });
    return results.map(ShutdownAffectedTransactionMapper.toDto);
  }
}
