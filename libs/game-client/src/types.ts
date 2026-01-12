export interface AuthenticateRequest {
  hash: string;
}

export enum RoundStatus {
  INITIALIZED = 'INITIALIZED',
  WAGERED = 'WAGERED',
}

export interface LatestRoundResponse {
  status: RoundStatus;
  round_id: string;
  bet_amount: number;
  win_amount: number;
}

export interface LatestRound {
  status: RoundStatus;
  roundId: string;
  betAmount: number;
  winAmount: number;
}

export interface AuthenticateResponse {
  currency: string;
  session_id: string;
  latest_round?: LatestRoundResponse;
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

export interface GetBalanceResponse {
  balance: number;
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
