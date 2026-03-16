export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export type BetLimit = {
  min: number;
  max: number;
};

export type RiskLevelBetLimits = Partial<Record<RiskLevel, BetLimit>>;
