import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import type { IHttpWebhookService } from '../services/http-webhook-service.interface';

export class RefundPendingTransactionsCommandInput {
  sessionId!: string;
}

export class RefundPendingTransactionsCommandOutput {}

export interface IRefundPendingTransactionsCommand {
  execute(
    args: RefundPendingTransactionsCommandInput,
  ): Promise<RefundPendingTransactionsCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class RefundPendingTransactionsCommand
  extends Command<
    RefundPendingTransactionsCommandInput,
    RefundPendingTransactionsCommandOutput
  >
  implements IRefundPendingTransactionsCommand
{
  private readonly _logger = new Logger(RefundPendingTransactionsCommand.name);

  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
  ) {
    super();
  }

  protected async implementation(): Promise<void> {
    const { sessionId } = this._input;

    const session = await this._dbContext.gameSessionRepository.get({
      gameSessionId: sessionId,
    });

    if (!session) {
      this._logger.warn(`Session ${sessionId} not found in database`);
      return;
    }

    const betTransactions = await this._dbContext.transactionRepository.list({
      sessionId,
      action: TransactionAction.BET,
    } as Partial<Transaction>);

    if (!betTransactions.length) {
      this._logger.log(`No BET transactions found for session ${sessionId}`);
      return;
    }

    const refundTransactions = await this._dbContext.transactionRepository.list(
      {
        sessionId,
        action: TransactionAction.REFUND,
      } as Partial<Transaction>,
    );

    const winTransactions = await this._dbContext.transactionRepository.list({
      sessionId,
      action: TransactionAction.WIN,
    } as Partial<Transaction>);

    const settledBetIds = new Set([
      ...refundTransactions.map((t) => t.betTransactionId),
      ...winTransactions.map((t) => t.betTransactionId),
    ]);

    const pendingBets = betTransactions.filter(
      (t) => !settledBetIds.has(t.transactionId),
    );

    if (!pendingBets.length) {
      this._logger.log(`No pending BET transactions for session ${sessionId}`);
      return;
    }

    // Group pending bets by roundId to determine round closure
    const roundBets = new Map<string, Transaction[]>();
    for (const bet of pendingBets) {
      const key = bet.roundId || bet.transactionId;
      const existing = roundBets.get(key);
      if (existing) {
        existing.push(bet);
      } else {
        roundBets.set(key, [bet]);
      }
    }

    const merchant = session.isDemo
      ? null
      : await this._dbContext.merchantRepository.get({
          merchantId: session.merchantId,
        });

    for (const [, bets] of roundBets) {
      for (let i = 0; i < bets.length; i++) {
        const betTransaction = bets[i];
        const isLastInRound = i === bets.length - 1;

        const refundTransaction =
          await this._dbContext.transactionRepository.create(
            new Transaction({
              action: TransactionAction.REFUND,
              amount: betTransaction.amount,
              betTransactionId: betTransaction.transactionId,
              currency: betTransaction.currency,
              externalSessionId: betTransaction.externalSessionId,
              gameId: betTransaction.gameId,
              isRoundClosed: isLastInRound,
              playerId: betTransaction.playerId,
              roundId: betTransaction.roundId,
              sessionId: betTransaction.sessionId,
            }),
          );

        if (!merchant) {
          continue;
        }

        try {
          await this._httpWebhookService.call(merchant, {
            action: TransactionAction.REFUND,
            amount: betTransaction.amount,
            currency: betTransaction.currency,
            game_id: betTransaction.gameId,
            is_round_closed: isLastInRound,
            player_id: betTransaction.playerId,
            round_id: betTransaction.roundId,
            session_id: betTransaction.externalSessionId,
            transaction_id: refundTransaction.transactionId,
            bet_transaction_id: betTransaction.transactionId,
          });
        } catch (error) {
          this._logger.error(
            `Failed to process refund for BET transaction ${betTransaction.transactionId} in session ${sessionId}`,
            error instanceof Error ? error.stack : error,
          );
        }
      }
    }
  }
}
