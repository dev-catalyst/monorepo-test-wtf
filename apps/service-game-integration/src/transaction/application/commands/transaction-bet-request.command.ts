import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import type { IHttpWebhookService } from '../services/http-webhook-service.interface';

export class TransactionBetRequestCommandInput {
  transaction: Transaction;
  merchantId: string;
}

export class TransactionBetRequestCommandOutput {
  balance: number;
  transactionId: string;
}

export interface ITransactionBetRequestCommand {
  execute(
    args: TransactionBetRequestCommandInput,
  ): Promise<TransactionBetRequestCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionBetRequestCommand
  extends Command<
    TransactionBetRequestCommandInput,
    TransactionBetRequestCommandOutput
  >
  implements ITransactionBetRequestCommand
{
  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
  ) {
    super();
  }

  protected async implementation(): Promise<TransactionBetRequestCommandOutput> {
    const { transaction, merchantId } = this._input;

    const merchant = await this._dbContext.merchantRepository.get({
      merchantId,
    });

    const query = {
      action: TransactionAction.BET,
      amount: transaction.amount,
      currency: transaction.currency,
      game_id: transaction.gameId,
      is_round_closed: transaction.isRoundClosed,
      player_id: transaction.playerId,
      round_id: transaction.roundId,
      session_id: transaction.externalSessionId,
      transaction_id: transaction.transactionId,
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
