import { Inject, Injectable, Scope } from '@nestjs/common';

import {
  ApiErrorCode,
  IntegrationErrorCode,
  ValidationException,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { QueryToken, ServiceToken } from '../../../common/di-tokens';
import type { IGameSessionActivityService } from '../../../game/application/services/game-session-activity-service.interface';
import { GameSessionActivityType } from '../../../game/domain/enums/game-session-activity.enum';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import type { IGetDemoGameBalanceQuery } from '../queries/get-demo-game-balance.query';
import type { IHttpWebhookService } from '../services/http-webhook-service.interface';
import { TransactionFailedRequestOutput } from './dto/transaction-failed-request.dto';

export class TransactionRefundRequestCommandInput {
  merchantId!: string;
  transaction!: Transaction;
}

export class TransactionRefundRequestCommandOutput {
  balance!: number;
  transactionId!: string;
}

export interface ITransactionRefundRequestCommand {
  execute(
    args: TransactionRefundRequestCommandInput,
  ): Promise<
    TransactionRefundRequestCommandOutput | TransactionFailedRequestOutput
  >;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionRefundRequestCommand
  extends Command<
    TransactionRefundRequestCommandInput,
    TransactionRefundRequestCommandOutput | TransactionFailedRequestOutput
  >
  implements ITransactionRefundRequestCommand
{
  private _preTxResult!:
    | TransactionRefundRequestCommandOutput
    | TransactionFailedRequestOutput;
  private _betTransactionAmount!: number;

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

  override async execute(
    input: TransactionRefundRequestCommandInput,
  ): Promise<
    TransactionRefundRequestCommandOutput | TransactionFailedRequestOutput
  > {
    this._input = input;
    const { transaction, merchantId } = input;

    // Phase 1: Pre-transaction — DB reads + HTTP webhook call

    const gameSession = await this._dbContext.gameSessionRepository.get({
      merchantId,
      gameSessionId: transaction.sessionId,
    });

    const betTransaction = await this._dbContext.transactionRepository.get({
      transactionId: transaction.betTransactionId,
      roundId: transaction.roundId,
    });

    if (!betTransaction) {
      throw new ValidationException(`Validation Error`, [
        {
          field: 'betTransactionId',
          message: `Bet transaction not found for the provided betTransactionId and roundId`,
          code: ApiErrorCode.TRANSACTION_NOT_FOUND,
        },
      ]);
    }

    this._betTransactionAmount = betTransaction.amount;

    // Handle demo mode balance calculation locally (DB-only, no HTTP)
    if (gameSession?.isDemo) {
      this._preTxResult = await this._getDemoGameBalanceQuery.execute({
        transaction,
      });
      return await super.execute(input);
    }

    const merchant = await this._dbContext.merchantRepository.get({
      merchantId,
    });

    if (!merchant) {
      return {
        error_code: IntegrationErrorCode.MERCHANT_NOT_FOUND,
        error_description: 'Merchant not found',
      };
    }

    const query = {
      action: TransactionAction.REFUND,
      amount: betTransaction.amount,
      currency: transaction.currency,
      game_id: transaction.gameId,
      is_round_closed: transaction.isRoundClosed,
      player_id: transaction.playerId,
      round_id: transaction.roundId,
      session_id: transaction.externalSessionId,
      transaction_id: transaction.transactionId,
      bet_transaction_id: betTransaction.transactionId,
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
    TransactionRefundRequestCommandOutput | TransactionFailedRequestOutput
  > {
    const { transaction } = this._input;
    const result = this._preTxResult;

    if ('error_code' in result) {
      return result;
    }

    await this._sessionActivityService.logActivity(
      transaction.sessionId,
      GameSessionActivityType.REFUND_PROCESSED,
      {
        transactionId: result.transactionId,
        amount: this._betTransactionAmount,
        currency: transaction.currency,
        roundId: transaction.roundId,
        gameId: transaction.gameId,
        playerId: transaction.playerId,
        betTransactionId: transaction.betTransactionId,
        balance: result.balance,
      },
    );

    return result;
  }
}
