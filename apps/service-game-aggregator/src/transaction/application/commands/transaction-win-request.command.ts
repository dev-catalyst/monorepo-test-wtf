import { Inject, Injectable, Scope } from '@nestjs/common';

import { ApiErrorCode, ValidationException } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { QueryToken, ServiceToken } from '../../../common/di-tokens';
import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import type { IGetDemoGameBalanceQuery } from '../queries/get-demo-game-balance.query';
import type { IHttpWebhookService } from '../services/http-webhook-service.interface';
import { TransactionFailedRequestOutput } from './dto/transaction-failed-request.dto';

export class TransactionWinRequestCommandInput {
  merchantId!: string;
  transaction!: Transaction;
}

export class TransactionWinRequestCommandOutput {
  balance!: number;
  transactionId!: string;
}

export interface ITransactionWinRequestCommand {
  execute(
    args: TransactionWinRequestCommandInput,
  ): Promise<
    TransactionWinRequestCommandOutput | TransactionFailedRequestOutput
  >;
}

@Injectable({ scope: Scope.REQUEST })
export class TransactionWinRequestCommand
  extends Command<
    TransactionWinRequestCommandInput,
    TransactionWinRequestCommandOutput | TransactionFailedRequestOutput
  >
  implements ITransactionWinRequestCommand
{
  constructor(
    @Inject(ServiceToken.HTTP_WEBHOOK_SERVICE)
    private readonly _httpWebhookService: IHttpWebhookService,
    @Inject(QueryToken.GET_DEMO_GAME_BALANCE)
    private readonly _getDemoGameBalanceQuery: IGetDemoGameBalanceQuery,
  ) {
    super();
  }

  protected async implementation(): Promise<
    TransactionWinRequestCommandOutput | TransactionFailedRequestOutput
  > {
    const { transaction, merchantId } = this._input;

    // Get the game session to check if it's demo mode
    const gameSession = await this._dbContext.gameSessionRepository.get({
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
      action: TransactionAction.WIN,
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
      error_code?: string;
      error_description?: string;
    }>(merchant, query);

    if (data.error_code) {
      return {
        error_code: data.error_code,
        error_description: data.error_description,
      };
    }

    return {
      balance: data.balance,
      transactionId: data.transaction_id,
    };
  }
}
