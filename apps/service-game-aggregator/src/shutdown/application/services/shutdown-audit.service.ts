import { Injectable, Scope } from '@nestjs/common';

import type { IDbContext } from '../../../common/application/db-context.interface';
import type {
  BlockedTransactionInfo,
  RefundedTransactionInfo,
  ShutdownAuditData,
} from '../../domain/dtos/shutdown-audit.dto';
import { ShutdownAffectedTransaction } from '../../domain/entities/shutdown-affected-transaction.entity';
import { ShutdownAuditLog } from '../../domain/entities/shutdown-audit-log.entity';
import type { IShutdownAuditService } from './shutdown-audit.service.interface';

@Injectable({ scope: Scope.REQUEST })
export class ShutdownAuditService implements IShutdownAuditService {
  async logAction(
    dbContext: IDbContext,
    data: ShutdownAuditData,
  ): Promise<void> {
    await dbContext.shutdownAuditRepository.create(
      new ShutdownAuditLog({
        shutdownId: data.shutdownId,
        action: data.action,
        details: data.details,
        ipAddress: data.ipAddress,
      }),
    );
  }

  async recordBlockedTransaction(
    dbContext: IDbContext,
    shutdownId: string,
    transaction: BlockedTransactionInfo,
  ): Promise<void> {
    await dbContext.shutdownAffectedTxRepository.create(
      new ShutdownAffectedTransaction({
        shutdownId,
        transactionId: transaction.id,
        roundId: transaction.roundId,
        playerId: transaction.playerId,
        merchantId: transaction.merchantId,
        sessionId: transaction.sessionId,
        action: 'BET',
        amount: transaction.amount,
        currency: transaction.currency,
        status: 'BLOCKED',
      }),
    );
  }

  async recordRefundedTransaction(
    dbContext: IDbContext,
    shutdownId: string,
    transaction: RefundedTransactionInfo,
  ): Promise<void> {
    await dbContext.shutdownAffectedTxRepository.create(
      new ShutdownAffectedTransaction({
        shutdownId,
        transactionId: transaction.originalTxId,
        roundId: transaction.roundId,
        playerId: transaction.playerId,
        merchantId: transaction.merchantId,
        sessionId: transaction.sessionId,
        action: 'PENDING',
        amount: transaction.amount,
        currency: transaction.currency,
        status: 'REFUNDED',
        details: {
          refundTxId: transaction.refundTxId,
          originalTxId: transaction.originalTxId,
        },
      }),
    );
  }
}
