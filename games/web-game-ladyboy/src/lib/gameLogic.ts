/* ================================
   Types
================================ */
import { LadyboyBonusType } from '@/store/useLadyboyStore';

import { COLORS, MULTIPLIER_TABLES, RiskLevel } from './constants';

type MultiplierRange = {
  min: number;
  max: number;
};

type RiskAnimationRanges = {
  bonus1: MultiplierRange;
  bonus2: MultiplierRange;
  bonus3: MultiplierRange;
  bonus4: MultiplierRange;
};

/* ================================
   Bonus Animation Config
================================ */

// TODO: Define actual bonus animation ranges for ladyboy game
export const BONUS_ANIMATION_RANGES: Record<RiskLevel, RiskAnimationRanges> = {
  low: {
    bonus1: { min: 7.46, max: 9.98 },
    bonus2: { min: 15.02, max: 15.02 },
    bonus3: { min: 25, max: 35 },
    bonus4: { min: 50, max: 50 },
  },

  medium: {
    bonus1: { min: 10.08, max: 14.92 },
    bonus2: { min: 19.96, max: 19.96 },
    bonus3: { min: 30.04, max: 70 },
    bonus4: { min: 100, max: 100 },
  },

  high: {
    bonus1: { min: 15, max: 20 },
    bonus2: { min: 25.21, max: 37.29 },
    bonus3: { min: 49.89, max: 125 },
    bonus4: { min: 175, max: 250 },
  },
};

/* ================================
   Bonus Animation Resolver
================================ */

/**
 * Determine which bonus animation should trigger
 * based on multiplier and risk level.
 */
export function getBonusAnimationType(
  multiplier: number,
  riskLevel: RiskLevel,
): LadyboyBonusType {
  const ranges = BONUS_ANIMATION_RANGES[riskLevel];

  const priority: LadyboyBonusType[] = ['bonus4', 'bonus3', 'bonus2', 'bonus1'];

  for (const type of priority) {
    const range = ranges[type as keyof RiskAnimationRanges];

    if (multiplier >= range.min && multiplier <= range.max) {
      return type;
    }
  }

  return 'none';
}

export function generateOutcome(currentRisk: RiskLevel): number {
  const r = Math.random();

  // TODO: Customize outcome generation for ladyboy game
  if (currentRisk === 'low') {
    if (r < 0.89) return parseFloat((Math.random() * 2.5).toFixed(2));
    if (r < 0.97)
      return parseFloat((Math.random() * (7 - 3.5) + 3.5).toFixed(2));
    return parseFloat((Math.random() * (50 - 10) + 10).toFixed(2));
  } else if (currentRisk === 'high') {
    if (r < 0.93) return parseFloat((Math.random() * 5).toFixed(2));
    if (r < 0.97)
      return parseFloat((Math.random() * (12.5 - 7.5) + 7.5).toFixed(2));
    if (r < 0.99)
      return parseFloat((Math.random() * (35 - 20) + 20).toFixed(2));
    if (r < 0.998)
      return parseFloat((Math.random() * (80 - 50) + 50).toFixed(2));
    return parseFloat((Math.random() * (250 - 125) + 125).toFixed(2));
  } else {
    if (r < 0.87) return parseFloat((Math.random() * 3).toFixed(2));
    if (r < 0.96) return parseFloat((Math.random() * (7 - 5) + 5).toFixed(2));
    if (r < 0.99)
      return parseFloat((Math.random() * (20 - 10) + 10).toFixed(2));
    if (r < 0.999)
      return parseFloat((Math.random() * (50 - 30) + 30).toFixed(2));
    return parseFloat((Math.random() * (100 - 70) + 70).toFixed(2));
  }
}

export function getMultiplierColor(val: number): string {
  if (val < 3) return COLORS.low;
  if (val < 25) return COLORS.medium;
  return COLORS.high;
}

/**
 * Generate a visual multiplier for animation display.
 */
export function generateVisualOutcome(
  currentRisk: RiskLevel,
  customRange?: { min: number; max: number },
): number {
  if (customRange) {
    const { min, max } = customRange;
    const visualOutcome = min + Math.random() * (max - min);
    return parseFloat(visualOutcome.toFixed(2));
  }

  const table = MULTIPLIER_TABLES[currentRisk];
  const index = Math.floor(Math.random() * table.length);

  return table[index].multiplier;
}
