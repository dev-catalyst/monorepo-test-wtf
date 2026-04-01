import { stgDifficultyParams } from './difficultyParams';
import { STGDifficulty, type STGDifficultyParams } from './types';

export interface STGProbabilityEntry {
  outcome: string;
  multiplier: number;
  probability: number;
}

export interface STGOutcomeResult {
  outcome: string;
  multiplier: number;
  difficulty: STGDifficultyParams;
}

/**
 * STG V2 — Certified Math Model
 *
 * Target RTP: 94.00%
 * No risk levels — single probability table
 * Outcomes map to accuracy percentages (100% down to 85% OR Below)
 */
export const STG_PROBABILITY_TABLE: STGProbabilityEntry[] = [
  { outcome: '100%', multiplier: 5, probability: 0.0002759311101 },
  { outcome: '99%', multiplier: 4.5, probability: 0.0004976849619 },
  { outcome: '98%', multiplier: 4, probability: 0.001005946628 },
  { outcome: '97%', multiplier: 3.5, probability: 0.002218534501 },
  { outcome: '96%', multiplier: 3, probability: 0.005228819181 },
  { outcome: '95%', multiplier: 2.5, probability: 0.01296301934 },
  { outcome: '94%', multiplier: 2.25, probability: 0.02068304471 },
  { outcome: '93%', multiplier: 2, probability: 0.03312395146 },
  { outcome: '92%', multiplier: 1.75, probability: 0.05287182468 },
  { outcome: '91%', multiplier: 1.5, probability: 0.08306051639 },
  { outcome: '90%', multiplier: 1.25, probability: 0.1254050713 },
  { outcome: '89%', multiplier: 1, probability: 0.1733287061 },
  { outcome: '88%', multiplier: 0.75, probability: 0.1955681696 },
  { outcome: '87%', multiplier: 0.5, probability: 0.1322436488 },
  { outcome: '86%', multiplier: 0.25, probability: 0.01485552304 },
  { outcome: '85% OR Below', multiplier: 0, probability: 0.1466696081 },
];

/**
 * Pre-computed cumulative probabilities for outcome selection.
 */
const cumulativeProbabilities: number[] = (() => {
  const cumProbs: number[] = [];
  let cumSum = 0;
  for (const entry of STG_PROBABILITY_TABLE) {
    cumSum += entry.probability;
    cumProbs.push(cumSum);
  }
  return cumProbs;
})();

/**
 * Maps an outcome index to STG difficulty params.
 * Higher multiplier outcomes get easier difficulty so the game
 * experience narratively matches the predetermined result.
 */
function outcomeToDifficulty(index: number): STGDifficultyParams {
  // Indices 0-2 (100%-98%, multiplier 5-4): EASY
  if (index <= 2) return stgDifficultyParams[STGDifficulty.EASY];
  // Indices 3-5 (97%-95%, multiplier 3.5-2.5): NORMAL
  if (index <= 5) return stgDifficultyParams[STGDifficulty.NORMAL];
  // Indices 6-8 (94%-92%, multiplier 2.25-1.75): HARD
  if (index <= 8) return stgDifficultyParams[STGDifficulty.HARD];
  // Indices 9-11 (91%-89%, multiplier 1.5-1): BRUTAL
  if (index <= 11) return stgDifficultyParams[STGDifficulty.BRUTAL];
  // Indices 12-15 (88%-85% OR Below, multiplier 0.75-0): NIGHTMARE
  return stgDifficultyParams[STGDifficulty.NIGHTMARE];
}

/**
 * Selects an STG outcome from the certified probability table
 * using a provably fair random number.
 *
 * @param randomNumber - A provably fair random number in [0, 1)
 * @returns The selected outcome with multiplier and mapped difficulty params
 */
export function computeSTGOutcome(randomNumber: number): STGOutcomeResult {
  for (let i = 0; i < cumulativeProbabilities.length; i++) {
    if (randomNumber < cumulativeProbabilities[i]) {
      const entry = STG_PROBABILITY_TABLE[i];
      return {
        outcome: entry.outcome,
        multiplier: entry.multiplier,
        difficulty: outcomeToDifficulty(i),
      };
    }
  }

  // Fallback to last entry (handles floating-point edge cases)
  const lastIndex = STG_PROBABILITY_TABLE.length - 1;
  const last = STG_PROBABILITY_TABLE[lastIndex];
  return {
    outcome: last.outcome,
    multiplier: last.multiplier,
    difficulty: outcomeToDifficulty(lastIndex),
  };
}
