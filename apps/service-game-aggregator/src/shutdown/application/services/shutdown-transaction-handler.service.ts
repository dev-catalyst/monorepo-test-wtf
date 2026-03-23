import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import { ShutdownLevel } from '@wtfstudios/common';

import type { IDbContext } from '../../../common/application/db-context.interface';
import { type IMessageQueue } from '../../../common/application/message-queue.interface';
import { DIToken, ServiceToken } from '../../../common/di-tokens';
import { EventType } from '../../../common/domain/event.interface';
import { Transaction } from '../../../transaction/domain/entities/transaction.entity';
import { TransactionAction } from '../../../transaction/domain/enums/transaction-action.enum';
import { TransactionEvent } from '../../../transaction/domain/events/transaction.event';
import { type PendingTransactionResult } from '../../domain/dtos/shutdown-audit.dto';
import type { IShutdownAuditService } from './shutdown-audit.service.interface';
import type { IShutdownTransactionHandlerService } from './shutdown-transaction-handler.service.interface';

@Injectable({ scope: Scope.REQUEST })
export class ShutdownTransactionHandlerService
  implements IShutdownTransactionHandlerService
{
  private readonly logger = new Logger(ShutdownTransactionHandlerService.name);

  constructor(
    @Inject(DIToken.DB_CONTEXT)
    private readonly dbContext: IDbContext,
    @Inject(ServiceToken.SHUTDOWN_AUDIT_SERVICE)
    private readonly auditService: IShutdownAuditService,
    @Inject(DIToken.MESSAGE_QUEUE_SERVICE)
    private readonly messageQueue: IMessageQueue,
  ) {}

  /**
   * Handle pending transactions when a shutdown is triggered.
   * Finds all pending BET transactions in the affected scope and either
   * refunds them (when refundPendingBets is true) or records them as blocked.
   *
   * @param shutdownId - The ID of the shutdown
   * @param level - The shutdown level (SYSTEM, GAME, MERCHANT, GAME_MERCHANT)
   * @param gameId - Optional game ID for GAME/GAME_MERCHANT shutdowns
   * @param merchantId - Optional merchant ID for MERCHANT/GAME_MERCHANT shutdowns
   * @param refundPendingBets - When true, creates refund transactions and emits Kafka events
   * @returns Summary of pending transaction handling
   */
  async handlePendingTransactions(
    shutdownId: string,
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
    refundPendingBets = false,
  ): Promise<PendingTransactionResult> {
    this.logger.log(
      `Handling pending transactions for shutdown ${shutdownId} at level ${level}`,
    );

    const result: PendingTransactionResult = {
      found: 0,
      refunded: 0,
      completed: 0,
      errors: [],
    };

    try {
      const baseFilters = {
        action: TransactionAction.BET,
        isRoundClosed: false,
      };

      // Find pending transactions and game sessions based on shutdown level
      let pendingTransactions: Transaction[];
      let gameSessions: Awaited<
        ReturnType<typeof this.dbContext.gameSessionRepository.findByIds>
      >;

      if (level === ShutdownLevel.GAME) {
        if (!gameId) {
          throw new Error('gameId is required for GAME level shutdowns');
        }
        pendingTransactions = await this.dbContext.transactionRepository.list({
          ...baseFilters,
          gameId,
        });
        const sessionIds = [
          ...new Set(pendingTransactions.map((t) => t.sessionId)),
        ];
        gameSessions =
          await this.dbContext.gameSessionRepository.findByIds(sessionIds);
      } else if (level === ShutdownLevel.GAME_MERCHANT) {
        if (!gameId) {
          throw new Error(
            'gameId is required for GAME_MERCHANT level shutdowns',
          );
        }
        if (!merchantId) {
          throw new Error(
            'merchantId is required for GAME_MERCHANT level shutdowns',
          );
        }
        // Query by gameId first (DB-level filter), then intersect with merchant sessions
        const allGameTransactions =
          await this.dbContext.transactionRepository.list({
            ...baseFilters,
            gameId,
          });
        const sessionIds = [
          ...new Set(allGameTransactions.map((t) => t.sessionId)),
        ];
        const allGameSessions =
          await this.dbContext.gameSessionRepository.findByIds(sessionIds);
        const merchantSessionIds = new Set(
          allGameSessions
            .filter((s) => s.merchantId === merchantId)
            .map((s) => s.gameSessionId),
        );
        pendingTransactions = allGameTransactions.filter((t) =>
          merchantSessionIds.has(t.sessionId),
        );
        gameSessions = allGameSessions.filter(
          (s) => s.merchantId === merchantId,
        );
      } else if (level === ShutdownLevel.MERCHANT) {
        if (!merchantId) {
          throw new Error(
            'merchantId is required for MERCHANT level shutdowns',
          );
        }
        gameSessions =
          await this.dbContext.gameSessionRepository.findByMerchantId(
            merchantId,
          );
        const sessionIds = gameSessions.map((s) => s.gameSessionId);
        pendingTransactions =
          await this.dbContext.transactionRepository.listBySessionIds(
            sessionIds,
            baseFilters,
          );
      } else {
        // SYSTEM level — all pending transactions
        pendingTransactions =
          await this.dbContext.transactionRepository.list(baseFilters);
        const sessionIds = [
          ...new Set(pendingTransactions.map((t) => t.sessionId)),
        ];
        gameSessions =
          await this.dbContext.gameSessionRepository.findByIds(sessionIds);
      }

      result.found = pendingTransactions.length;

      this.logger.log(
        `Found ${result.found} pending transactions for shutdown ${shutdownId}`,
      );

      const sessionToMerchantMap = new Map(
        gameSessions.map((s) => [s.gameSessionId, s.merchantId]),
      );

      this.logger.debug(
        `Fetched ${gameSessions.length} game sessions for merchant lookup`,
      );

      for (const transaction of pendingTransactions) {
        try {
          const txMerchantId =
            sessionToMerchantMap.get(transaction.sessionId) ?? 'UNKNOWN';

          if (refundPendingBets) {
            // Create a REFUND transaction
            const refundTx = await this.dbContext.transactionRepository.create(
              new Transaction({
                action: TransactionAction.REFUND,
                amount: transaction.amount,
                currency: transaction.currency,
                gameId: transaction.gameId,
                isRoundClosed: true,
                playerId: transaction.playerId,
                roundId: transaction.roundId,
                sessionId: transaction.sessionId,
                externalSessionId: transaction.externalSessionId,
                betTransactionId: transaction.transactionId,
              }),
            );

            // Record as refunded in audit trail
            await this.auditService.recordRefundedTransaction(
              this.dbContext,
              shutdownId,
              {
                originalTxId: transaction.transactionId,
                refundTxId: refundTx.transactionId,
                roundId: transaction.roundId,
                playerId: transaction.playerId,
                merchantId: txMerchantId,
                sessionId: transaction.sessionId,
                amount: transaction.amount,
                currency: transaction.currency,
              },
            );

            // Emit Kafka event
            this.messageQueue.emit(
              new TransactionEvent(EventType.TRANSACTION_REFUND_REQUEST, {
                merchantId: txMerchantId,
                transaction: refundTx,
              }),
            );

            result.refunded++;
            this.logger.debug(
              `Refunded transaction ${transaction.transactionId} for shutdown ${shutdownId}`,
            );
          } else {
            // Record as blocked in audit trail
            await this.auditService.recordBlockedTransaction(
              this.dbContext,
              shutdownId,
              {
                id: transaction.transactionId,
                roundId: transaction.roundId,
                playerId: transaction.playerId,
                merchantId: txMerchantId,
                sessionId: transaction.sessionId,
                amount: transaction.amount,
                currency: transaction.currency,
              },
            );

            result.completed++;
            this.logger.debug(
              `Blocked transaction ${transaction.transactionId} for shutdown ${shutdownId}`,
            );
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : 'Unknown error';
          result.errors.push({
            transactionId: transaction.transactionId,
            error: errorMessage,
          });
          this.logger.error(
            `Failed to process transaction ${transaction.transactionId}: ${errorMessage}`,
          );
        }
      }

      this.logger.log(
        `Completed handling pending transactions for shutdown ${shutdownId}: ${result.completed} blocked, ${result.refunded} refunded`,
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Error handling pending transactions for shutdown ${shutdownId}`,
        error,
      );
      throw error;
    }
  }
}
