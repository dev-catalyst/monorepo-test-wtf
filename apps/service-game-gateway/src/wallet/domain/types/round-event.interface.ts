export interface BalanceRequest {
  action: 'BALANCE';
  session_id: string;
}

export interface BetRequest {
  action: 'BET';
  amount: number;
  session_id: string;
  round_id?: string;
}

export interface WinRequest {
  action: 'WIN';
  amount: number;
  session_id: string;
  round_id?: string;
  is_round_closed: boolean;
}

export interface CommonResponse {
  status: 'success' | 'error';
  error_code?: string;
  error_description?: string;
}

export interface BalanceResponse extends CommonResponse {
  balance: number;
  transaction_id?: string;
}

export interface BetResponse extends CommonResponse {
  balance?: number;
  transaction_id?: string;
}

export interface WinResponse extends CommonResponse {
  balance: number;
  transaction_id: string;
  round_id: string;
}
