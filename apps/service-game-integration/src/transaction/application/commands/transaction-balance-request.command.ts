import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import { type IHttpWebhookService } from '../services/http-webhook-service.interface';

export class TransactionBalanceRequestCommandInput {
  transaction: Transaction;
  merchantId: string;
}

export class TransactionBalanceRequestCommandOutput {
  balance: number;
}

export interface ITransactionBalanceRequestCommand {
  execute(
    args: TransactionBalanceRequestCommandInput,
  ): Promise<TransactionBalanceRequestCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionBalanceRequestCommand
  extends Command<
    TransactionBalanceRequestCommandInput,
    TransactionBalanceRequestCommandOutput
  >
  implements ITransactionBalanceRequestCommand
{
  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
  ) {
    super();
  }

  protected async implementation(): Promise<TransactionBalanceRequestCommandOutput> {
    const { transaction, merchantId } = this._input;

    const merchant = await this._dbContext.merchantRepository.get({
      merchantId,
    });

    const query = {
      action: TransactionAction.BALANCE,
      currency: transaction.currency,
      player_id: transaction.playerId,
      session_id: transaction.externalSessionId,
    };

    const { data } = await this._httpWebhookService.call<{
      balance: number;
    }>(merchant, query);

    return {
      balance: data.balance,
    };
  }
}
