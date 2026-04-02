/* ================================
   Types
================================ */
import { COLORS, RiskLevel } from './constants';

export type BonusAnimationType = 'pee' | 'phone' | 'poo' | 'plunger' | 'none';

type MultiplierRange = {
  min: number;
  max: number;
};

type RiskAnimationRanges = {
  pee: MultiplierRange;
  phone: MultiplierRange;
  poo: MultiplierRange;
  plunger: MultiplierRange;
};

/* ================================
   Bonus Animation Config
================================ */

export const BONUS_ANIMATION_RANGES: Record<RiskLevel, RiskAnimationRanges> = {
  low: {
    pee: { min: 7.46, max: 9.98 },
    phone: { min: 15.02, max: 15.02 },
    poo: { min: 25, max: 35 },
    plunger: { min: 50, max: 50 },
  },

  medium: {
    pee: { min: 10.08, max: 14.92 },
    phone: { min: 19.96, max: 19.96 },
    poo: { min: 30.04, max: 70 },
    plunger: { min: 100, max: 100 },
  },

  high: {
    pee: { min: 15, max: 20 },
    phone: { min: 25.21, max: 37.29 },
    poo: { min: 49.89, max: 125 },
    plunger: { min: 175, max: 250 },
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
): BonusAnimationType {
  const ranges = BONUS_ANIMATION_RANGES[riskLevel];

  const priority: BonusAnimationType[] = ['plunger', 'poo', 'phone', 'pee'];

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

  if (currentRisk === 'low') {
    // Low Risk: max 50x
    if (r < 0.89) return parseFloat((Math.random() * 2.5).toFixed(2)); // 0-2.5x (no animation)
    if (r < 0.97)
      return parseFloat((Math.random() * (7 - 3.5) + 3.5).toFixed(2)); // 3.5-7x (pee)
    return parseFloat((Math.random() * (50 - 10) + 10).toFixed(2)); // 10-50x (poo)
  } else if (currentRisk === 'high') {
    // High Risk: max 250x (higher variance)
    if (r < 0.93) return parseFloat((Math.random() * 5).toFixed(2)); // 0-5x (no animation)
    if (r < 0.97)
      return parseFloat((Math.random() * (12.5 - 7.5) + 7.5).toFixed(2)); // 7.5-12.5x (pee)
    if (r < 0.99)
      return parseFloat((Math.random() * (35 - 20) + 20).toFixed(2)); // 20-35x (poo)
    if (r < 0.998)
      return parseFloat((Math.random() * (80 - 50) + 50).toFixed(2)); // 50-80x (phone)
    return parseFloat((Math.random() * (250 - 125) + 125).toFixed(2)); // 125-250x (plunger)
  } else {
    // Medium Risk: max 100x (balanced)
    if (r < 0.87) return parseFloat((Math.random() * 3).toFixed(2)); // 0-3x (no animation)
    if (r < 0.96) return parseFloat((Math.random() * (7 - 5) + 5).toFixed(2)); // 5-7x (pee)
    if (r < 0.99)
      return parseFloat((Math.random() * (20 - 10) + 10).toFixed(2)); // 10-20x (poo)
    if (r < 0.999)
      return parseFloat((Math.random() * (50 - 30) + 30).toFixed(2)); // 30-50x (phone)
    return parseFloat((Math.random() * (100 - 70) + 70).toFixed(2)); // 70-100x (plunger)
  }
}

export function getMultiplierColor(val: number): string {
  // Color mapping aligned with bonus animation ranges
  // Purple (low): Small wins, no bonus animation
  // Blue (medium): Mid-range wins, pee/poo animations
  // Yellow (high): Big wins, phone/plunger animations
  if (val < 3) return COLORS.low; // 0-3x: no animation range
  if (val < 25) return COLORS.medium; // 3-25x: pee/poo animation range
  return COLORS.high; // 25x+: phone/plunger animation range
}

/**
 * Generate a visual multiplier for animation display.
 * Samples from backend-provided multiplier outcomes when available,
 * falls back to local random distribution otherwise.
 *
 * @param currentRisk - The current risk level (low, medium, high)
 * @param multipliers - Backend-provided multiplier values for the current risk level
 * @param customRange - Optional custom range for bonus modes (e.g., { min: 5, max: 25 } for pee bonus)
 * @returns A random multiplier within the appropriate range
 */
export function generateVisualOutcome(
  currentRisk: RiskLevel,
  multipliers: number[],
  customRange?: { min: number; max: number },
): number {
  // Use custom range if provided (for bonus modes like pee animation)
  if (customRange) {
    const { min, max } = customRange;
    const visualOutcome = min + Math.random() * (max - min);
    return parseFloat(visualOutcome.toFixed(2));
  }

  // Pick a random multiplier from the backend-provided math model outcomes
  if (multipliers && multipliers.length > 0) {
    const index = Math.floor(Math.random() * multipliers.length);
    return multipliers[index];
  }

  // Fallback: generate a visual-only outcome when backend data is not yet available
  return generateOutcome(currentRisk);
}
