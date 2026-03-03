import { BONUS_ANIMATION_RANGES, COLORS, MULTIPLIER_RANGES } from './constants';
import { RiskLevel } from './types';

export type BonusAnimationType = 'none' | 'pee' | 'poo' | 'phone' | 'plunger';

export const EMOJIS = ['💩', '🐠', '💊', '💎', '🦆', '🧼', '🚬'];

/**
 * Generate demo outcome for testing (matches math model probabilities).
 * NOTE: In production, outcomes will come from backend math model.
 *
 * Low Risk (0-50x):
 * - 89% chance: 0-2.5x (no animation)
 * - 8% chance: 3.5-7x (pee animation)
 * - 3% chance: 10-50x (poo animation)
 *
 * Medium Risk (0-100x):
 * - 87% chance: 0-3x (no animation)
 * - 9% chance: 5-7x (pee animation)
 * - 3% chance: 10-20x (poo animation)
 * - 0.9% chance: 30-50x (phone animation)
 * - 0.1% chance: 70-100x (plunger animation)
 *
 * High Risk (0-250x):
 * - 93% chance: 0-5x (no animation)
 * - 4% chance: 7.5-12.5x (pee animation)
 * - 2% chance: 20-35x (poo animation)
 * - 0.8% chance: 50-80x (phone animation)
 * - 0.2% chance: 125-250x (plunger animation)
 */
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
 * This matches the math model ranges for each risk level.
 *
 * @param currentRisk - The current risk level (low, medium, high)
 * @param customRange - Optional custom range for bonus modes (e.g., { min: 5, max: 25 } for pee bonus)
 * @returns A random multiplier within the appropriate range
 */
export function generateVisualOutcome(
  currentRisk: RiskLevel,
  customRange?: { min: number; max: number },
): number {
  // Use custom range if provided (for bonus modes like pee animation)
  if (customRange) {
    const { min, max } = customRange;
    const visualOutcome = min + Math.random() * (max - min);
    return parseFloat(visualOutcome.toFixed(2));
  }

  // Otherwise use the risk level ranges from math model
  const range = MULTIPLIER_RANGES[currentRisk];
  const visualOutcome = range.min + Math.random() * (range.max - range.min);

  return parseFloat(visualOutcome.toFixed(2));
}

/**
 * Determine which bonus animation should be triggered based on multiplier and risk level.
 *
 * @param multiplier - The win multiplier
 * @param riskLevel - The current risk level (low, medium, high)
 * @returns The bonus animation type to trigger
 */
export function getBonusAnimationType(
  multiplier: number,
  riskLevel: RiskLevel,
): BonusAnimationType {
  const ranges = BONUS_ANIMATION_RANGES[riskLevel];

  // Check plunger first (highest multipliers)
  if (
    'plunger' in ranges &&
    multiplier >= ranges.plunger.min &&
    multiplier <= ranges.plunger.max
  ) {
    return 'plunger';
  }

  // Check phone
  if (
    'phone' in ranges &&
    multiplier >= ranges.phone.min &&
    multiplier <= ranges.phone.max
  ) {
    return 'phone';
  }

  // Check poo
  if (multiplier >= ranges.poo.min && multiplier <= ranges.poo.max) {
    return 'poo';
  }

  // Check pee
  if (multiplier >= ranges.pee.min && multiplier <= ranges.pee.max) {
    return 'pee';
  }

  // No animation for small wins
  return 'none';
}
