import { Module } from '@nestjs/common';

import { CommandToken, ServiceToken } from '../common/di-tokens';
import { TransactionBalanceRequestCommand } from './application/commands/transaction-balance-request.command';
import { TransactionBetRequestCommand } from './application/commands/transaction-bet-request.command';
import { TransactionRefundRequestCommand } from './application/commands/transaction-refund-request.command';
import { TransactionWinRequestCommand } from './application/commands/transaction-win-request.command';
import { TransactionController } from './infrastructure/api/transaction.controller';
import { TransactionControllerKafka } from './infrastructure/kafka/transaction.controller';
import { HttpWebhookService } from './infrastructure/services/http-webhook.service';

@Module({
  imports: [],
  controllers: [TransactionController, TransactionControllerKafka],
  providers: [
    {
      provide: ServiceToken.HTTP_WEBHOOK_SERVICE,
      useClass: HttpWebhookService,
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
