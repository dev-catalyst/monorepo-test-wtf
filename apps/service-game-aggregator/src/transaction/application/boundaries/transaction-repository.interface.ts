import { Transaction } from '../../domain/entities/transaction.entity';

export interface ITransactionRepository {
  get(args: Partial<Transaction>): Promise<Transaction | null>;

  list(args: Partial<Transaction>): Promise<Transaction[]>;

  listBySessionIds(
    sessionIds: string[],
    filters?: Partial<Transaction>,
  ): Promise<Transaction[]>;

  create(args: Transaction): Promise<Transaction>;

  update(
    transactionId: string,
    args: Partial<Transaction>,
  ): Promise<Transaction>;
}
