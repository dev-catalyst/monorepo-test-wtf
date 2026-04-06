import { RISK_LEVELS } from './constants';

export type RiskLevel = (typeof RISK_LEVELS)[number];

export type GameMode = 'manual' | 'auto';

// TODO: Define ladyboy-specific types for game objects and animations
export interface LadyboyGameObject {
  id: string;
  x: number;
  y: number;
  rotation: number;
  // Add more properties specific to ladyboy game objects
}

export interface NotificationPill {
  multiplier: number;
  winAmount: number;
  borderColor?: string;
}
