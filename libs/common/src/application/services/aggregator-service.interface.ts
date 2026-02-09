/* ===================== REQUEST TYPES ===================== */

export interface AggregatorBalanceRequest {
  action: 'BALANCE';
  session_id: string;
}

export interface AggregatorBetRequest {
  action: 'BET';
  amount: number;
  session_id: string;
  round_id?: string;
}

export interface AggregatorWinRequest {
  action: 'WIN';
  amount: number;
  session_id: string;
  round_id?: string;
}

export type AggregatorRequest =
  | AggregatorBalanceRequest
  | AggregatorBetRequest
  | AggregatorWinRequest;

/* ===================== RESPONSE TYPES ===================== */

export interface AggregatorCommonResponse {
  status: 'success' | 'error';
  error_code?: string;
  error_description?: string;
}

export interface AggregatorBalanceResponse extends AggregatorCommonResponse {
  balance: number;
}

export interface AggregatorBetResponse extends AggregatorCommonResponse {
  balance?: number;
  transaction_id?: string;
  round_id?: string;
}

export interface AggregatorWinResponse extends AggregatorCommonResponse {
  balance: number;
  transaction_id: string;
  round_id: string;
}

export type AggregatorResponse =
  | AggregatorBalanceResponse
  | AggregatorBetResponse
  | AggregatorWinResponse;

export interface IAggregatorAPIService {
  /**
   * Calls the game aggregator API
   *
   * @param payload Aggregator request payload
   * @returns Aggregator response
   */
  call<T extends AggregatorResponse = AggregatorResponse>(
    payload: AggregatorRequest,
  ): Promise<T>;
}
