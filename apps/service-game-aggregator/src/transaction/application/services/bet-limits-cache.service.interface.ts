import { RiskLevelBetLimits } from '@wtfstudios/common';

export type BetLimitsCacheKey = {
  merchantId: string;
  gameId: string;
};

export type EffectiveBetLimits = {
  minBet: number;
  maxBet: number;
  betLimits?: RiskLevelBetLimits;
};

export interface IBetLimitsCacheService {
  getEffectiveBetLimits(
    key: BetLimitsCacheKey,
  ): Promise<EffectiveBetLimits | null>;

  setEffectiveBetLimits(
    key: BetLimitsCacheKey,
    limits: EffectiveBetLimits,
  ): Promise<void>;

  invalidateEffectiveBetLimits(key: BetLimitsCacheKey): Promise<void>;
}
