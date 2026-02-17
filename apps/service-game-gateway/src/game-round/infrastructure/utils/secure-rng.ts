import { randomBytes } from 'node:crypto';

/**
 * Cryptographically secure random float in [0, 1).
 * Uses crypto.randomBytes for GLI-19 compliant randomness.
 */
export function secureRandom(): number {
  const bytes = randomBytes(4);
  return bytes.readUInt32BE(0) / 0x100000000;
}

export interface ProbabilityEntry {
  outcome: string;
  multiplier: number;
  probability: number;
}

export interface SelectedOutcome {
  entry: ProbabilityEntry;
  index: number;
}

/**
 * Selects an outcome from a probability table using a random value
 * and pre-computed cumulative probabilities.
 * Returns both the selected entry and its index.
 */
export function selectOutcome(
  rng: number,
  table: ProbabilityEntry[],
  cumulativeProbabilities: number[],
): SelectedOutcome {
  if (table.length === 0 || cumulativeProbabilities.length === 0) {
    throw new Error(
      'Cannot select outcome: probability table and cumulative probabilities must be non-empty',
    );
  }

  for (let i = 0; i < cumulativeProbabilities.length; i++) {
    if (rng < cumulativeProbabilities[i]) {
      return { entry: table[i], index: i };
    }
  }

  return { entry: table[table.length - 1], index: table.length - 1 };
}
