import { Injectable, Scope } from '@nestjs/common';

import type { IDbContext } from '../../../common/application/db-context.interface';
import type {
  BlockedTransactionInfo,
  RefundedTransactionInfo,
  ShutdownAuditData,
} from '../../domain/dtos/shutdown-audit.dto';

@Injectable({ scope: Scope.REQUEST })
export class ShutdownAuditService {
  /**
   * Log shutdown action to audit trail
   */
  async logAction(
    dbContext: IDbContext,
    data: ShutdownAuditData,
  ): Promise<void> {
    await dbContext.shutdownAuditRepository.create({
      shutdown_id: data.shutdownId,
      action: data.action,
      details: data.details,
      ip_address: data.ipAddress,
    });
  }

  /**
   * Record a transaction that was blocked during shutdown
   */
  async recordBlockedTransaction(
    dbContext: IDbContext,
    shutdownId: string,
    transaction: BlockedTransactionInfo,
  ): Promise<void> {
    await dbContext.shutdownAffectedTxRepository.create({
      shutdown_id: shutdownId,
      transaction_id: transaction.id,
      round_id: transaction.roundId,
      player_id: transaction.playerId,
      merchant_id: transaction.merchantId,
      session_id: transaction.sessionId,
      action: 'BET',
      amount: transaction.amount,
      currency: transaction.currency,
      status: 'BLOCKED',
    });
  }

  /**
   * Record a transaction that was refunded during shutdown
   */
  async recordRefundedTransaction(
    dbContext: IDbContext,
    shutdownId: string,
    transaction: RefundedTransactionInfo,
  ): Promise<void> {
    await dbContext.shutdownAffectedTxRepository.create({
      shutdown_id: shutdownId,
      transaction_id: transaction.originalTxId,
      round_id: transaction.roundId,
      player_id: transaction.playerId,
      merchant_id: transaction.merchantId,
      session_id: transaction.sessionId,
      action: 'PENDING',
      amount: transaction.amount,
      currency: transaction.currency,
      status: 'REFUNDED',
      details: {
        refundTxId: transaction.refundTxId,
        originalTxId: transaction.originalTxId,
      },
    });
  }
}
