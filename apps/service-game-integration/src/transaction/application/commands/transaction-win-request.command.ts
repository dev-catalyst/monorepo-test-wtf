import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { Transaction } from '../../domain/entities/transaction.entity';
import type { IHttpWebhookService } from '../services/http-webhook-service.interface';

export class TransactionWinRequestCommandInput {
  transaction: Transaction;
  merchantId: string;
}

export class TransactionWinRequestCommandOutput {
  balance: number;
  transactionId: string;
}

export interface ITransactionWinRequestCommand {
  execute(
    args: TransactionWinRequestCommandInput,
  ): Promise<TransactionWinRequestCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionWinRequestCommand
  extends Command<
    TransactionWinRequestCommandInput,
    TransactionWinRequestCommandOutput
  >
  implements ITransactionWinRequestCommand
{
  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
  ) {
    super();
  }

  protected async implementation(): Promise<TransactionWinRequestCommandOutput> {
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
