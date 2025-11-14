import { Injectable, Logger } from '@nestjs/common';

import { ApiErrorCode, ValidationException } from '@wtfstudios/common';

import {
  GameAdapterRequest,
  GameAdapterResponse,
  IGameClientAdapter,
} from '../../../application/boundaries/game-client-adapter.interface';
import { TransactionAction } from '../../../domain/enums/transaction-action.enum';

@Injectable()
export class WtfGameClientAdapter implements IGameClientAdapter {
  private readonly _logger = new Logger(WtfGameClientAdapter.name);

  async validateRequest(
    headers: Record<string, string>,
    data: unknown,
  ): Promise<void> {
    this._logger.log(`validateRequest; // TODO:`);

    // TODO: Implement authentication/authorization validation using data from headers

    if (!data || typeof data !== 'object') {
      throw new ValidationException('Invalid request data', [
        {
          field: 'data',
          message: 'Request data must be an object',
          code: ApiErrorCode.INVALID_REQUEST_FORMAT,
        },
      ]);
    }
  }

  transformRequest(request: { [key: string]: unknown }): GameAdapterRequest {
    this._logger.log(`transformRequest; ${JSON.stringify(request)}`);

    const { action, amount, session_id, round_id, bet_transaction_id } =
      request as {
        action: string;
        amount?: number;
        session_id: string;
        round_id: string;
        bet_transaction_id?: string;
      };

    // Map string action to enum
    let transactionAction: TransactionAction;
    switch (action?.toLowerCase()) {
      case 'bet':
        transactionAction = TransactionAction.BET;
        break;
      case 'win':
        transactionAction = TransactionAction.WIN;
        break;
      case 'refund':
        transactionAction = TransactionAction.REFUND;
        break;
      case 'balance':
      default:
        transactionAction = TransactionAction.BALANCE;
        break;
    }

    return {
      action: transactionAction,
      amount,
      gameSessionId: session_id,
      roundId: round_id,
      betTransactionId: bet_transaction_id,
    };
  }

  transformResponse(response: GameAdapterResponse): { [key: string]: unknown } {
    const { transaction, response: txResponse } = response;

    this._logger.log(`transformResponse; ${JSON.stringify(txResponse)}`);

    return {
      status: 'success',
      balance: txResponse.balance,
      transaction_id: txResponse.transactionId || transaction?.transactionId,
    };
  }

  transformError(error: Error, details?: unknown): Error {
    this._logger.warn(`transformError: ${error.message}`, error.stack);

    return new Error(`WTF Game Client Error: ${error.message}`);
  }
}
