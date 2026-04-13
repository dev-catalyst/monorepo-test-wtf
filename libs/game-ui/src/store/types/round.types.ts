import { GameRoundStatus } from '@wtfstudios/game-client';

/**
 * Frontend view states for round-based UI rendering
 * These states map to the game flow defined in rgs-frontend-sequence.mermaid
 */
export enum RoundViewState {
  /** No active round - ready to place a bet */
  NO_ROUND = 'NO_ROUND',
  /** Round is active - game in progress */
  ROUND_ACTIVE = 'ROUND_ACTIVE',
  /** Waiting for endRound API response */
  AWAITING_RESULTS = 'AWAITING_RESULTS',
  /** Round complete - showing results */
  ROUND_COMPLETE = 'ROUND_COMPLETE',
}

/**
 * Extended round state for frontend tracking
 * Supports multiple simultaneous rounds
 */
export interface GameRoundState {
  /** Unique round identifier from backend */
  roundId: string;
  /** Current view state for UI rendering */
  viewState: RoundViewState;
  /** Amount wagered on this round */
  betAmount: number;
  /** Amount won (0 until round completes) */
  winAmount: number;
  /** Original status from RGS API */
  backendStatus: GameRoundStatus;
  /** Timestamp for ordering multiple rounds */
  createdAt: number;
  /** Flag for optimistic UI updates during API calls */
  isProcessing: boolean;
}

/**
 * Maps backend RoundStatus to frontend RoundViewState
 * Used during session recovery and state updates
 */
export function mapStatusToViewState(
  status: GameRoundStatus | null,
  isEnded: boolean,
): RoundViewState {
  if (!status) {
    return RoundViewState.NO_ROUND;
  }

  if (isEnded) {
    return RoundViewState.ROUND_COMPLETE;
  }

  // Both INITIALIZED and WAGERED mean the round is active
  if (
    status === GameRoundStatus.INITIALIZED ||
    status === GameRoundStatus.WAGERED
  ) {
    return RoundViewState.ROUND_ACTIVE;
  }

  return RoundViewState.NO_ROUND;
}
