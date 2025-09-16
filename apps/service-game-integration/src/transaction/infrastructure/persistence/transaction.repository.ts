import { Injectable } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { ITransactionRepository } from '../../application/boundaries/transaction-repository.interface';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionMapper } from './transaction.mapper';

@Injectable()
export class TransactionRepository
  extends PrismaRepository<'transaction'>
  implements ITransactionRepository
{
  constructor(protected readonly _client: DatabaseClient) {
    super(_client, 'transaction');
  }

  async get(args: Partial<Transaction>): Promise<Transaction | null> {
    const where = TransactionMapper.toWhereEntity(args);

    const transaction = await this.repository.findFirst({
      where,
    });

    if (!transaction) {
      return null;
    }

    return TransactionMapper.toDto(transaction);
  }

  async create(args: Partial<Transaction>): Promise<Transaction> {
    const data = TransactionMapper.toCreateEntity(args);

    const transaction = await this.repository.create({
      data,
    });

    return TransactionMapper.toDto(transaction);
  }
}
