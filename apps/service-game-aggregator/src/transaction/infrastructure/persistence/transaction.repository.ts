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
      orderBy: { created_at: 'desc' },
    });

    if (!transaction) {
      return null;
    }

    return TransactionMapper.toDto(transaction);
  }

  async list(args: Partial<Transaction>): Promise<Transaction[]> {
    const where = TransactionMapper.toWhereEntity(args);

    const transactions = await this.repositoryTx.findMany({
      where,
      orderBy: { created_at: 'desc' },
    });

    return transactions.map(TransactionMapper.toDto);
  }

  async listBySessionIds(
    sessionIds: string[],
    filters: Partial<Transaction> = {},
  ): Promise<Transaction[]> {
    if (sessionIds.length === 0) return [];

    const where = {
      ...TransactionMapper.toWhereEntity(filters),
      session_id: { in: sessionIds },
    };

    const transactions = await this.repositoryTx.findMany({
      where,
      orderBy: { created_at: 'desc' },
    });

    return transactions.map(TransactionMapper.toDto);
  }

  async update(
    transactionId: string,
    args: Partial<Transaction>,
  ): Promise<Transaction> {
    const data = TransactionMapper.toUpdateEntity(args);

    const transaction = await this.repositoryTx.update({
      where: { id: transactionId },
      data,
    });

    return TransactionMapper.toDto(transaction);
  }

  async create(args: Transaction): Promise<Transaction> {
    const data = TransactionMapper.toCreateEntity(args);

    const transaction = await this.repositoryTx.create({
      data,
    });

    return TransactionMapper.toDto(transaction);
  }
}
