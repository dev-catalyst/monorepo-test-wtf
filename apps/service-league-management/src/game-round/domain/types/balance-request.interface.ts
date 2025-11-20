export interface BalanceRequest {
  action: 'BALANCE';
  session_id: string;
  round_id?: string;
}

export interface BalanceResponse {
  status: 'success' | 'error';
  balance?: number;
  transaction_id?: string;
  error_code?: string;
  error_description?: string;
}
