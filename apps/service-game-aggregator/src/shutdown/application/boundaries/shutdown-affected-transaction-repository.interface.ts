import { ShutdownAffectedTransactions } from '@wtfstudios/db-client-aggregator';

export interface IShutdownAffectedTransactionRepository {
  create(data: {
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
  }): Promise<ShutdownAffectedTransactions>;

  findByShutdownId(shutdownId: string): Promise<ShutdownAffectedTransactions[]>;
}
