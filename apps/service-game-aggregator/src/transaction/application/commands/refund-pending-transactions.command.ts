import { Injectable, Logger, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { EventType } from '../../../common/domain/event.interface';
import { Merchant } from '../../../merchant/domain/entities/merchant.entity';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import { TransactionEvent } from '../../domain/events/transaction.event';

export class RefundPendingTransactionsCommandInput {
  sessionId!: string;
}

export class RefundPendingTransactionsCommandOutput {}

export interface IRefundPendingTransactionsCommand {
  execute(
    args: RefundPendingTransactionsCommandInput,
  ): Promise<RefundPendingTransactionsCommandOutput>;
}

interface PendingRefundPlan {
  merchant: Merchant | null;
  rounds: Transaction[][];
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

  private _plan: PendingRefundPlan | null = null;

  override async execute(
    input: RefundPendingTransactionsCommandInput,
  ): Promise<RefundPendingTransactionsCommandOutput> {
    this._input = input;

    // Phase 1: Pre-transaction — DB reads + grouping outside the tx budget.
    this._plan = await this._buildPlan(input.sessionId);

    if (!this._plan) {
      return {};
    }

    // Phase 2: Transaction — fast DB-only writes via super.execute().
    return await super.execute(input);
  }

  protected async implementation(): Promise<RefundPendingTransactionsCommandOutput> {
    const plan = this._plan;
    if (!plan) {
      return {};
    }

    const { merchant, rounds } = plan;

    // Buffer events locally and only register them on the EventDispatcher
    // after the loop succeeds. The Command base class can retry the tx on
    // P2034 conflicts; if a retry is triggered mid-loop the local buffer is
    // discarded with the failed attempt, so we never leak events that
    // reference rolled-back refund IDs.
    const pendingEvents: TransactionEvent[] = [];

    for (const bets of rounds) {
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

        pendingEvents.push(
          new TransactionEvent(EventType.TRANSACTION_REFUND_REQUEST, {
            merchantId: merchant.merchantId,
            transaction: refundTransaction,
          }),
        );
      }
    }

    // All inserts succeeded — hand the events to the dispatcher. The base
    // Command class fires dispatchEvents() after commitTransaction() returns.
    for (const event of pendingEvents) {
      this._eventDispatcher.register(event);
    }

    return {};
  }

  private async _buildPlan(
    sessionId: string,
  ): Promise<PendingRefundPlan | null> {
    const session = await this._dbContext.gameSessionRepository.get({
      gameSessionId: sessionId,
    });

    if (!session) {
      this._logger.warn(`Session ${sessionId} not found in database`);
      return null;
    }

    const betTransactions = await this._dbContext.transactionRepository.list({
      sessionId,
      action: TransactionAction.BET,
    } as Partial<Transaction>);

    if (!betTransactions.length) {
      this._logger.log(`No BET transactions found for session ${sessionId}`);
      return null;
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
      return null;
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

    return {
      merchant,
      rounds: Array.from(roundBets.values()),
    };
  }
}
