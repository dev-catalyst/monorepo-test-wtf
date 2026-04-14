export type STGRoundStatus = 'pending' | 'drinking' | 'completed';

export type STGRoundDifficulty = 'NORMAL' | 'DRUNK' | 'PARALYTIC_DRUNK';

export interface STGGameConfig {
  level: number;
  shakeIntensity: number;
}

export interface STGRound {
  roundId: string;
  betAmount: number;
  // difficulty: STGRoundDifficulty; // TODO: Add difficulty back when we migrate to Pixi.js
  outcome: string;
  multiplier: number;
  winAmount: number;
  status: STGRoundStatus;
  gameConfig: STGGameConfig | null;
}
