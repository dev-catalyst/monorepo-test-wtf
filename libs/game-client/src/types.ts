import { RiskLevel, type RiskLevelBetLimits } from '@wtfstudios/common';

export interface AuthenticateRequest {
  hash: string;
}

export enum RoundStatus {
  INITIALIZED = 'INITIALIZED',
  WAGERED = 'WAGERED',
  SETTLED = 'SETTLED',
  CANCELED = 'CANCELED',
  REFUNDED = 'REFUNDED',
  COMPLETED = 'COMPLETED',
}

export interface LatestRoundResponse {
  status: RoundStatus;
  round_id: string;
  bet_amount: number;
  win_amount: number;
  is_round_closed: boolean;
}

export interface LatestRound {
  status: RoundStatus;
  roundId: string;
  betAmount: number;
  winAmount: number;
  isRoundClosed: boolean;
}

export interface AuthenticateResponse {
  currency: string;
  session_id: string;
  latest_round?: LatestRoundResponse;
  bet_limits?: RiskLevelBetLimits;
  event_types?: Record<string, Record<string, number[]>>;
}

export interface PlaceBetRequest {
  amount: number;
  risk_level?: RiskLevel;
}

export interface PlaceBetResponse {
  balance: number;
  transaction_id: string;
  round_id: string;
}

export interface EndRoundRequest {
  round_id: string;
}

export interface EndRoundResponse {
  balance: number;
  transaction_id: string;
  round_id: string;
  win_amount: number;
}

export interface GetBalanceResponse {
  balance: number;
}

export type GameEventType = 'SPIN_START' | 'PLINKO_DROP' | 'FLUSH_EVENT';

export interface TrackEventRequest {
  round_id: string;
  event_type: GameEventType;
  data?: Record<string, unknown>;
}

export interface GameResult {
  outcome: string;
  result: number;
  multiplier: number;
}

export interface TrackEventResponse {
  event_id: string;
  round_id: string;
  event_type: string;
  timestamp: string;
  is_round_closed: boolean;
  round_results?: GameResult;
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
