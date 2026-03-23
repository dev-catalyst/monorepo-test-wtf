import type { ShutdownAffectedTransaction } from '../../domain/entities/shutdown-affected-transaction.entity';

export interface IShutdownAffectedTransactionRepository {
  create(
    data: ShutdownAffectedTransaction,
  ): Promise<ShutdownAffectedTransaction>;

  findByShutdownId(shutdownId: string): Promise<ShutdownAffectedTransaction[]>;
}
