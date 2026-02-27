import { Inject, Module, type OnModuleInit } from '@nestjs/common';

import type { IMessageQueue } from '../common/application/message-queue.interface';
import {
  CommandToken,
  DIToken,
  QueryToken,
  ServiceToken,
} from '../common/di-tokens';
import { EventType } from '../common/domain/event.interface';
import { GameModule } from '../game/game.module';
import { CreateTransactionCommand } from './application/commands/create-transaction.command';
import { RefundPendingTransactionsCommand } from './application/commands/refund-pending-transactions.command';
import { TransactionBalanceRequestCommand } from './application/commands/transaction-balance-request.command';
import { TransactionBetRequestCommand } from './application/commands/transaction-bet-request.command';
import { TransactionRefundRequestCommand } from './application/commands/transaction-refund-request.command';
import { TransactionWinRequestCommand } from './application/commands/transaction-win-request.command';
import { GetDemoGameBalanceQuery } from './application/queries/get-demo-game-balance.query';
import { TransactionController } from './infrastructure/api/transaction.controller';
import { GameClientFactory } from './infrastructure/factory/game-client/game-client.factory';
import { WtfGameClientAdapter } from './infrastructure/factory/game-client/wtf-game-client.adapter';
import { TransactionControllerKafka } from './infrastructure/kafka/transaction.controller';
import { HttpWebhookService } from './infrastructure/services/http-webhook.service';

@Module({
  imports: [GameModule],
  controllers: [TransactionControllerKafka, TransactionController],
  providers: [
    {
      provide: ServiceToken.HTTP_WEBHOOK_SERVICE,
      useClass: HttpWebhookService,
    },
    {
      provide: DIToken.GAME_CLIENT_FACTORY,
      useClass: GameClientFactory,
    },
    WtfGameClientAdapter,
    {
      provide: QueryToken.GET_DEMO_GAME_BALANCE,
      useClass: GetDemoGameBalanceQuery,
    },
    {
      provide: CommandToken.CREATE_TRANSACTION,
      useClass: CreateTransactionCommand,
    },
    {
      provide: CommandToken.TRANSACTION_BALANCE_REQUEST,
      useClass: TransactionBalanceRequestCommand,
    },
    {
      provide: CommandToken.TRANSACTION_BET_REQUEST,
      useClass: TransactionBetRequestCommand,
    },
    {
      provide: CommandToken.TRANSACTION_REFUND_REQUEST,
      useClass: TransactionRefundRequestCommand,
    },
    {
      provide: CommandToken.TRANSACTION_WIN_REQUEST,
      useClass: TransactionWinRequestCommand,
    },
    {
      provide: CommandToken.REFUND_PENDING_TRANSACTIONS,
      useClass: RefundPendingTransactionsCommand,
    },
  ],
  exports: [],
})
export class TransactionModule implements OnModuleInit {
  constructor(
    @Inject(DIToken.MESSAGE_QUEUE_SERVICE)
    private readonly _messageQueueService: IMessageQueue,
  ) {}

  async onModuleInit(): Promise<void> {
    this._messageQueueService.subscribeToResponseOf(
      EventType.TRANSACTION_BALANCE_REQUEST,
    );
    this._messageQueueService.subscribeToResponseOf(
      EventType.TRANSACTION_BET_REQUEST,
    );
    this._messageQueueService.subscribeToResponseOf(
      EventType.TRANSACTION_WIN_REQUEST,
    );
    this._messageQueueService.subscribeToResponseOf(
      EventType.TRANSACTION_REFUND_REQUEST,
    );
    await this._messageQueueService.connect();
  }
}
