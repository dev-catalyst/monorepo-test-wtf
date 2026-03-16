import { Inject, Injectable, Scope } from '@nestjs/common';

import { IntegrationErrorCode } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { QueryToken, ServiceToken } from '../../../common/di-tokens';
import type { IGameSessionActivityService } from '../../../game/application/services/game-session-activity-service.interface';
import { GameSessionActivityType } from '../../../game/domain/enums/game-session-activity.enum';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import type { IGetDemoGameBalanceQuery } from '../queries/get-demo-game-balance.query';
import type { IGetEffectiveBetLimitsQuery } from '../queries/get-effective-bet-limits.query';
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
  private _preTxResult!:
    | TransactionBetRequestCommandOutput
    | TransactionFailedRequestOutput;

  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
    @Inject(QueryToken.GET_DEMO_GAME_BALANCE)
    private readonly _getDemoGameBalanceQuery: IGetDemoGameBalanceQuery,
    @Inject(ServiceToken.GAME_SESSION_ACTIVITY_SERVICE)
    private readonly _sessionActivityService: IGameSessionActivityService,
    @Inject(QueryToken.GET_EFFECTIVE_BET_LIMITS)
    private readonly _getEffectiveBetLimitsQuery: IGetEffectiveBetLimitsQuery,
  ) {
    super();
  }

  override async execute(
    input: TransactionBetRequestCommandInput,
  ): Promise<
    TransactionBetRequestCommandOutput | TransactionFailedRequestOutput
  > {
    this._input = input;
    const { merchantId, transaction } = input;

    // Phase 1: Pre-transaction — DB reads + HTTP webhook call
    const gameSession = await this._dbContext.gameSessionRepository.get({
      merchantId,
      gameSessionId: transaction.sessionId,
    });

    // Handle demo mode balance calculation locally (DB-only, no HTTP)
    if (gameSession?.isDemo) {
      this._preTxResult = await this._getDemoGameBalanceQuery.execute({
        transaction,
      });
      return await super.execute(input);
    }

    // Handle regular mode with merchant webhook
    const merchant = await this._dbContext.merchantRepository.get({
      merchantId,
    });

    if (!merchant) {
      return {
        error_code: IntegrationErrorCode.MERCHANT_NOT_FOUND,
        error_description: 'Merchant not found',
      };
    }

    if (transaction.amount <= 0) {
      return {
        error_code: IntegrationErrorCode.INVALID_AMOUNT,
        error_description: 'Bet amount must be greater than zero',
      };
    }

    const limits = await this._getEffectiveBetLimitsQuery.execute({
      merchantId,
      gameId: transaction.gameId,
    });

    if (limits) {
      if (transaction.amount < limits.minBet) {
        return {
          error_code: IntegrationErrorCode.BET_TOO_SMALL,
          error_description: `Minimum bet is ${limits.minBet}`,
        };
      }

      if (transaction.amount > limits.maxBet) {
        return {
          error_code: IntegrationErrorCode.BET_TOO_LARGE,
          error_description: `Maximum bet is ${limits.maxBet}`,
        };
      }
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

    this._preTxResult = {
      balance: data.balance,
      transactionId: data.transaction_id,
    };

    // Phase 2: Transaction — fast DB-only operations via super.execute()
    return await super.execute(input);
  }

  protected async implementation(): Promise<
    TransactionBetRequestCommandOutput | TransactionFailedRequestOutput
  > {
    const { transaction } = this._input;
    const result = this._preTxResult;

    if ('error_code' in result) {
      return result;
    }

    await this._sessionActivityService.logActivity(
      transaction.sessionId,
      GameSessionActivityType.BET_PLACED,
      {
        transactionId: result.transactionId,
        amount: transaction.amount,
        currency: transaction.currency,
        roundId: transaction.roundId,
        gameId: transaction.gameId,
        playerId: transaction.playerId,
        balance: result.balance,
      },
    );

    return result;
  }
}
