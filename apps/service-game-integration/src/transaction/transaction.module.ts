import { Module } from '@nestjs/common';

import { CommandToken, DIToken, ServiceToken } from '../common/di-tokens';
import { CreateTransactionCommand } from './application/commands/create-transaction.command';
import { TransactionBalanceRequestCommand } from './application/commands/transaction-balance-request.command';
import { TransactionBetRequestCommand } from './application/commands/transaction-bet-request.command';
import { TransactionRefundRequestCommand } from './application/commands/transaction-refund-request.command';
import { TransactionWinRequestCommand } from './application/commands/transaction-win-request.command';
import { TransactionController } from './infrastructure/api/transaction.controller';
import { GameClientFactory } from './infrastructure/factory/game-client/game-client.factory';
import { WtfGameClientAdapter } from './infrastructure/factory/game-client/wtf-game-client.adapter';
import { TransactionControllerKafka } from './infrastructure/kafka/transaction.controller';
import { HttpWebhookService } from './infrastructure/services/http-webhook.service';

@Module({
  imports: [],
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
  ],
  exports: [],
})
export class TransactionModule {}
