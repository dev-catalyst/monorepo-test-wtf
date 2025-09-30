import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { Transaction } from '../../domain/entities/transaction.entity';
import type { IHttpWebhookService } from '../services/http-webhook-service.interface';

export class TransactionRefundRequestCommandInput {
  transaction: Transaction;
  merchantId: string;
}

export class TransactionRefundRequestCommandOutput {
  balance: number;
  transactionId: string;
}

export interface ITransactionRefundRequestCommand {
  execute(
    args: TransactionRefundRequestCommandInput,
  ): Promise<TransactionRefundRequestCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionRefundRequestCommand
  extends Command<
    TransactionRefundRequestCommandInput,
    TransactionRefundRequestCommandOutput
  >
  implements ITransactionRefundRequestCommand
{
  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
  ) {
    super();
  }

  protected async implementation(): Promise<TransactionRefundRequestCommandOutput> {
    const { transaction, merchantId } = this._input;

    const merchant = await this._dbContext.merchantRepository.get({
      merchantId,
    });

    const query = {
      action: transaction.action,
      amount: transaction.amount,
      currency: transaction.currency,
      game_id: transaction.gameId,
      is_round_closed: transaction.isRoundClosed,
      player_id: transaction.playerId,
      round_id: transaction.roundId,
      session_id: transaction.externalSessionId,
      transaction_id: transaction.transactionId,
      bet_transaction_id: transaction.betTransactionId,
    };

    const { data } = await this._httpWebhookService.call<{
      balance: number;
      transaction_id: string;
    }>(merchant, query);

    return {
      balance: data.balance,
      transactionId: data.transaction_id,
    };
  }
}
