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
