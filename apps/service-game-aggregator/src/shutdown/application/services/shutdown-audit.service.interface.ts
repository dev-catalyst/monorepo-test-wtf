import type { IDbContext } from '../../../common/application/db-context.interface';
import type {
  BlockedTransactionInfo,
  RefundedTransactionInfo,
  ShutdownAuditData,
} from '../../domain/dtos/shutdown-audit.dto';

export interface IShutdownAuditService {
  logAction(dbContext: IDbContext, data: ShutdownAuditData): Promise<void>;

  recordBlockedTransaction(
    dbContext: IDbContext,
    shutdownId: string,
    transaction: BlockedTransactionInfo,
  ): Promise<void>;

  recordRefundedTransaction(
    dbContext: IDbContext,
    shutdownId: string,
    transaction: RefundedTransactionInfo,
  ): Promise<void>;
}
