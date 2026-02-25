import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { QueryToken, ServiceToken } from '../../../common/di-tokens';
import type { IGameSessionActivityService } from '../../../game/application/services/game-session-activity-service.interface';
import { GameSessionActivityType } from '../../../game/domain/enums/game-session-activity.enum';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import { type IGetDemoGameBalanceQuery } from '../queries/get-demo-game-balance.query';
import { type IHttpWebhookService } from '../services/http-webhook-service.interface';
import { TransactionFailedRequestOutput } from './dto/transaction-failed-request.dto';

export class TransactionBalanceRequestCommandInput {
  merchantId!: string;
  transaction!: Transaction;
}

export class TransactionBalanceRequestCommandOutput {
  balance!: number;
}

export interface ITransactionBalanceRequestCommand {
  execute(
    args: TransactionBalanceRequestCommandInput,
  ): Promise<
    TransactionBalanceRequestCommandOutput | TransactionFailedRequestOutput
  >;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionBalanceRequestCommand
  extends Command<
    TransactionBalanceRequestCommandInput,
    TransactionBalanceRequestCommandOutput | TransactionFailedRequestOutput
  >
  implements ITransactionBalanceRequestCommand
{
  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
    @Inject(QueryToken.GET_DEMO_GAME_BALANCE)
    private readonly _getDemoGameBalanceQuery: IGetDemoGameBalanceQuery,
    @Inject(ServiceToken.GAME_SESSION_ACTIVITY_SERVICE)
    private readonly _sessionActivityService: IGameSessionActivityService,
  ) {
    super();
  }

  protected async implementation(): Promise<
    TransactionBalanceRequestCommandOutput | TransactionFailedRequestOutput
  > {
    const { merchantId, transaction } = this._input;

    const gameSession = await this._dbContext.gameSessionRepository.get({
      merchantId,
      gameSessionId: transaction.sessionId,
    });

    if (gameSession?.isDemo) {
      return this._getDemoGameBalanceQuery.execute({
        transaction,
      });
    }

    // Handle regular mode with merchant webhook
    const merchant = await this._dbContext.merchantRepository.get({
      merchantId,
    });

    if (!merchant) {
      return {
        error_code: 'merchant_not_found',
        error_description: 'Merchant not found',
      };
    }

    const query: Record<string, unknown> = {
      action: TransactionAction.BALANCE,
      currency: transaction.currency,
      player_id: transaction.playerId,
      session_id: transaction.externalSessionId,
    };

    const { data } = await this._httpWebhookService.call<{
      balance: number;
      error_code?: string;
      error_description?: string;
    }>(merchant, query);

    if (data.error_code) {
      return {
        error_code: data.error_code,
        error_description: data.error_description,
      };
    }

    await this._sessionActivityService.logActivity(
      transaction.sessionId,
      GameSessionActivityType.BALANCE_CHECKED,
      {
        balance: data.balance,
        currency: transaction.currency,
        playerId: transaction.playerId,
      },
    );

    return {
      balance: data.balance,
    };
  }
}
