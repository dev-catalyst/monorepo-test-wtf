import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';

export interface GameAdapterRequest {
  action: TransactionAction;
  amount: number;
  gameSessionId: string;
  roundId: string;
  betTransactionId?: string;
}

export interface GameAdapterResponse {
  transaction: Transaction;
  response: { balance: number; transactionId?: string };
}

export interface IGameClientAdapter {
  validateRequest(
    headers: Record<string, string>,
    data: unknown,
  ): Promise<void>;

  transformRequest(request: { [key: string]: unknown }): GameAdapterRequest;

  transformResponse(response: GameAdapterResponse): {
    [key: string]: unknown;
  };

  transformError(error: Error, details?: unknown): Error;
}
