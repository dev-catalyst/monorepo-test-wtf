export interface BetRequest {
  action: 'BET';
  amount: number;
  session_id: string;
  round_id?: string;
}

export interface BetResponse {
  status: 'success' | 'error';
  balance?: number;
  transaction_id?: string;
  error_code?: string;
  error_description?: string;
}
