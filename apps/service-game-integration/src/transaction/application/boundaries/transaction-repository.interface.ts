import { Transaction } from '../../domain/entities/transaction.entity';

export interface ITransactionRepository {
  get(args: Partial<Transaction>): Promise<Transaction | null>;

  create(args: Transaction): Promise<Transaction>;
}
