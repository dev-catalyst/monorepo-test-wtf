import { Controller, Inject, Logger, UseFilters } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';

import { KafkaExceptionFilter, MessageQueuePayload } from '@wtfstudios/common';

import { CommandToken } from '../../../common/di-tokens';
import { EventType } from '../../../common/domain/event.interface';
import { TransactionFailedRequestOutput } from '../../application/commands/dto/transaction-failed-request.dto';
import { type IRefundPendingTransactionsCommand } from '../../application/commands/refund-pending-transactions.command';
import {
  type ITransactionBalanceRequestCommand,
  TransactionBalanceRequestCommandInput,
  TransactionBalanceRequestCommandOutput,
} from '../../application/commands/transaction-balance-request.command';
import {
  type ITransactionBetRequestCommand,
  TransactionBetRequestCommandInput,
  TransactionBetRequestCommandOutput,
} from '../../application/commands/transaction-bet-request.command';
import {
  type ITransactionRefundRequestCommand,
  TransactionRefundRequestCommandInput,
  TransactionRefundRequestCommandOutput,
} from '../../application/commands/transaction-refund-request.command';
import {
  type ITransactionWinRequestCommand,
  TransactionWinRequestCommandInput,
  TransactionWinRequestCommandOutput,
} from '../../application/commands/transaction-win-request.command';

@Controller()
@UseFilters(KafkaExceptionFilter)
export class TransactionControllerKafka {
  private readonly _logger = new Logger(TransactionControllerKafka.name);

  constructor(
    @Inject(CommandToken.TRANSACTION_BALANCE_REQUEST)
    private readonly _balanceRequestCommand: ITransactionBalanceRequestCommand,
    @Inject(CommandToken.TRANSACTION_BET_REQUEST)
    private readonly _betRequestCommand: ITransactionBetRequestCommand,
    @Inject(CommandToken.TRANSACTION_WIN_REQUEST)
    private readonly _winRequestCommand: ITransactionWinRequestCommand,
    @Inject(CommandToken.TRANSACTION_REFUND_REQUEST)
    private readonly _refundRequestCommand: ITransactionRefundRequestCommand,
    @Inject(CommandToken.REFUND_PENDING_TRANSACTIONS)
    private readonly _refundPendingTransactionsCommand: IRefundPendingTransactionsCommand,
  ) {}

  private async processSessionRefund(
    sessionId: string,
    eventType: string,
  ): Promise<void> {
    try {
      await this._refundPendingTransactionsCommand.execute({
        sessionId,
      });
    } catch (error) {
      this._logger.error(
        `Failed to refund pending transactions for session ${sessionId} on ${eventType}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw error;
    }
  }

  @MessagePattern(EventType.TRANSACTION_BALANCE_REQUEST)
  handleBalanceRequest(
    @MessageQueuePayload() payload: TransactionBalanceRequestCommandInput,
  ): Promise<
    TransactionBalanceRequestCommandOutput | TransactionFailedRequestOutput
  > {
    return this._balanceRequestCommand.execute(payload);
  }

  @MessagePattern(EventType.TRANSACTION_BET_REQUEST)
  handleBetRequest(
    @MessageQueuePayload() payload: TransactionBetRequestCommandInput,
  ): Promise<
    TransactionBetRequestCommandOutput | TransactionFailedRequestOutput
  > {
    return this._betRequestCommand.execute(payload);
  }

  @MessagePattern(EventType.TRANSACTION_WIN_REQUEST)
  handleWinRequest(
    @MessageQueuePayload() payload: TransactionWinRequestCommandInput,
  ): Promise<
    TransactionWinRequestCommandOutput | TransactionFailedRequestOutput
  > {
    return this._winRequestCommand.execute(payload);
  }

  @MessagePattern(EventType.TRANSACTION_REFUND_REQUEST)
  handleRefundRequest(
    @MessageQueuePayload() payload: TransactionRefundRequestCommandInput,
  ): Promise<
    TransactionRefundRequestCommandOutput | TransactionFailedRequestOutput
  > {
    return this._refundRequestCommand.execute(payload);
  }

  @MessagePattern(EventType.GAME_SESSION_INVALIDATED)
  async handleGameSessionInvalidated(
    @MessageQueuePayload() payload: { id: string },
  ): Promise<void> {
    await this.processSessionRefund(
      payload.id,
      EventType.GAME_SESSION_INVALIDATED,
    );
  }

  @MessagePattern(EventType.GAME_SESSION_EXPIRED)
  async handleGameSessionExpired(
    @MessageQueuePayload() payload: { id: string },
  ): Promise<void> {
    await this.processSessionRefund(payload.id, EventType.GAME_SESSION_EXPIRED);
  }
}
