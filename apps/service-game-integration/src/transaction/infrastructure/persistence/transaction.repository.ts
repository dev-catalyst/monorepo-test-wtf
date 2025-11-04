import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import { ITransactionRepository } from '../../application/boundaries/transaction-repository.interface';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionMapper } from './transaction.mapper';

@Injectable({ scope: Scope.REQUEST })
export class TransactionRepository
  extends PrismaRepository<'transaction'>
  implements ITransactionRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'transaction');
  }

  async get(args: Partial<Transaction>): Promise<Transaction | null> {
    const where = TransactionMapper.toWhereEntity(args);

    const transaction = await this.repositoryTx.findFirst({
      where,
    });

    if (!transaction) {
      return null;
    }

    return TransactionMapper.toDto(transaction);
  }

  async create(args: Partial<Transaction>): Promise<Transaction> {
    const data = TransactionMapper.toCreateEntity(args);

    const transaction = await this.repositoryTx.create({
      data,
    });

    return TransactionMapper.toDto(transaction);
  }
}
