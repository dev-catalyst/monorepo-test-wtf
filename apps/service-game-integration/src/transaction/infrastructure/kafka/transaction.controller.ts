import { Controller, Inject } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';

import { CommandToken } from '../../../common/di-tokens';
import { EventType } from '../../../common/domain/event.interface';
import { MessageQueuePayload } from '../../../common/infrastructure/decorators/kafka-payload.decorator';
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
} from '../../application/commands/transaction-refund-request.command';
import {
  type ITransactionWinRequestCommand,
  TransactionWinRequestCommandInput,
} from '../../application/commands/transaction-win-request.command';

@Controller()
export class TransactionControllerKafka {
  constructor(
    @Inject(CommandToken.TRANSACTION_BALANCE_REQUEST)
    private readonly _balanceRequestCommand: ITransactionBalanceRequestCommand,
    @Inject(CommandToken.TRANSACTION_BET_REQUEST)
    private readonly _betRequestCommand: ITransactionBetRequestCommand,
    @Inject(CommandToken.TRANSACTION_WIN_REQUEST)
    private readonly _winRequestCommand: ITransactionWinRequestCommand,
    @Inject(CommandToken.TRANSACTION_REFUND_REQUEST)
    private readonly _refundRequestCommand: ITransactionRefundRequestCommand,
  ) {}

  @MessagePattern(EventType.TRANSACTION_BALANCE_REQUEST)
  handleBalanceRequest(
    @MessageQueuePayload() payload: TransactionBalanceRequestCommandInput,
  ): Promise<TransactionBalanceRequestCommandOutput> {
    return this._balanceRequestCommand.execute(payload);
  }

  @MessagePattern(EventType.TRANSACTION_BET_REQUEST)
  handleBetRequest(
    @MessageQueuePayload() payload: TransactionBetRequestCommandInput,
  ): Promise<TransactionBetRequestCommandOutput> {
    return this._betRequestCommand.execute(payload);
  }

  @MessagePattern(EventType.TRANSACTION_WIN_REQUEST)
  handleWinRequest(
    @MessageQueuePayload() payload: TransactionWinRequestCommandInput,
  ): Promise<TransactionBetRequestCommandOutput> {
    return this._winRequestCommand.execute(payload);
  }

  @MessagePattern(EventType.TRANSACTION_REFUND_REQUEST)
  handleRefundRequest(
    @MessageQueuePayload() payload: TransactionRefundRequestCommandInput,
  ) {
    this._refundRequestCommand.execute(payload).then();
  }
}
