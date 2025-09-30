import { TransactionAction } from '../../domain/enums/transaction-action.enum';

export interface GameAdapterRequest {
  action: TransactionAction;
  amount: number;
  gameSessionId: string;
  roundId: string;
}

export interface GameAdapterResponse {
  [key: string]: unknown;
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
