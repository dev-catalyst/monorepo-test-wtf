export interface AuthenticateRequest {
  hash: string;
}

export interface AuthenticateResponse {
  currency: string;
  game_id: string;
  player_id: string;
  merchant_id: string;
  session_id: string;
}

export interface PlaceBetRequest {
  session_id: string;
  amount: number;
}

export interface PlaceBetResponse {
  balance: number;
  transaction_id: string;
  round_id: string;
}

export interface EndRoundRequest {
  session_id: string;
}

export interface EndRoundResponse {
  success: boolean;
  balance: number;
  currency: string;
  winAmount: number;
}

export interface APIError {
  statusCode: number;
  message: string;
  error?: string;
}

export class GameClientError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly originalError?: unknown,
  ) {
    super(message);
    this.name = 'GameClientError';
  }
}

