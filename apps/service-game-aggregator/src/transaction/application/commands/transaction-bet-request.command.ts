import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { QueryToken, ServiceToken } from '../../../common/di-tokens';
import type { IGameSessionActivityService } from '../../../game/application/services/game-session-activity-service.interface';
import { GameSessionActivityType } from '../../../game/domain/enums/game-session-activity.enum';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import type { IGetDemoGameBalanceQuery } from '../queries/get-demo-game-balance.query';
import type { IHttpWebhookService } from '../services/http-webhook-service.interface';
import { TransactionFailedRequestOutput } from './dto/transaction-failed-request.dto';

export class TransactionBetRequestCommandInput {
  merchantId!: string;
  transaction!: Transaction;
}

export class TransactionBetRequestCommandOutput {
  balance!: number;
  transactionId!: string;
}

export interface ITransactionBetRequestCommand {
  execute(
    args: TransactionBetRequestCommandInput,
  ): Promise<
    TransactionBetRequestCommandOutput | TransactionFailedRequestOutput
  >;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionBetRequestCommand
  extends Command<
    TransactionBetRequestCommandInput,
    TransactionBetRequestCommandOutput | TransactionFailedRequestOutput
  >
  implements ITransactionBetRequestCommand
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
    TransactionBetRequestCommandOutput | TransactionFailedRequestOutput
  > {
    const { merchantId, transaction } = this._input;

    const gameSession = await this._dbContext.gameSessionRepository.get({
      merchantId,
      gameSessionId: transaction.sessionId,
    });

    // Handle demo mode balance calculation locally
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
      GameSessionActivityType.BET_PLACED,
      {
        transactionId: data.transaction_id,
        amount: transaction.amount,
        currency: transaction.currency,
        roundId: transaction.roundId,
        gameId: transaction.gameId,
        playerId: transaction.playerId,
        balance: data.balance,
      },
    );

    return {
      balance: data.balance,
      transactionId: data.transaction_id,
    };
  }
}
