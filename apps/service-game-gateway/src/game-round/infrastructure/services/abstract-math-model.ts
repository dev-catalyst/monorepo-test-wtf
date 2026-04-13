import { createHash } from 'node:crypto';

import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';

import type {
  GameResult,
  IMathModel,
} from '../../application/boundaries/math-model.interface';
import { type ProbabilityEntry, selectOutcome } from '../utils/secure-rng';

export interface MathModelData<TRiskLevel extends string = string> {
  name: string;
  version: string;
  targetRTP: number;
  hash: string;
  riskLevelTables: Record<TRiskLevel, ProbabilityEntry[]>;
  riskLevelConfig: {
    defaultLevel: TRiskLevel;
    availableLevels: TRiskLevel[];
  };
}

/**
 * Abstract base class for GLI-19 compliant certified math models.
 *
 * Provides SHA256 integrity validation of probability tables,
 * cumulative probability pre-computation, and secure RNG-based
 * outcome selection.
 */
export abstract class AbstractMathModel implements IMathModel {
  private _validated = false;
  private _cumulativeProbabilities: Record<string, number[]> = {};

  protected abstract readonly modelData: MathModelData;

  abstract getEventType(): string;

  /**
   * Validates the model's integrity via SHA256 hash check.
   * Runs once on first play, then caches the result.
   */
  validate(): void {
    if (this._validated) return;

    const hashPayload = {
      riskLevelTables: this.modelData.riskLevelTables,
      targetRTP: this.modelData.targetRTP,
      version: this.modelData.version,
    };

    const computed = createHash('sha256')
      .update(stableStringify(hashPayload))
      .digest('hex');

    if (computed !== this.modelData.hash) {
      throw new Error(
        `Math model integrity check failed for ${this.modelData.name}! ` +
          `Expected hash ${this.modelData.hash}, got ${computed}. ` +
          'Data may have been tampered with.',
      );
    }

    for (const level of this.modelData.riskLevelConfig.availableLevels) {
      const table = this.modelData.riskLevelTables[level];
      if (table && Array.isArray(table)) {
        const cumProbs: number[] = [];
        let cumSum = 0;
        for (const entry of table) {
          cumSum += entry.probability;
          cumProbs.push(cumSum);
        }
        this._cumulativeProbabilities[level] = cumProbs;
      }
    }

    deepFreeze(this.modelData);
    this._validated = true;
  }

  readonly randomNumberCount = 1;

  readonly isMultiStep: boolean = false;

  /**
   * Play a round using this math model.
   * Validates integrity on first call, then selects outcome using the
   * provided provably fair random number.
   */
  play(randomNumbers: number[], data?: Record<string, unknown>): GameResult {
    this.validate();

    if (!randomNumbers?.length) {
      throw new Error('At least one random number is required');
    }

    const rng = randomNumbers[0];
    if (rng < 0 || rng >= 1) {
      throw new Error('Random number must be in range [0, 1)');
    }

    const riskLevel = this.resolveRiskLevel(data);
    const table = this.modelData.riskLevelTables[riskLevel];
    const cumProbs = this._cumulativeProbabilities[riskLevel];

    if (!table || !cumProbs) {
      throw new Error(
        `No probability table found for risk level: ${riskLevel}`,
      );
    }
    const { entry, index } = selectOutcome(rng, table, cumProbs);

    return {
      outcome: entry.outcome,
      result: index,
      multiplier: entry.multiplier,
    };
  }

  getMultipliersByRiskLevel(): Record<string, number[]> {
    const result: Record<string, number[]> = {};

    for (const level of this.modelData.riskLevelConfig.availableLevels) {
      const table = this.modelData.riskLevelTables[level];
      if (table) {
        result[level] = table.map((entry) => entry.multiplier);
      }
    }

    return result;
  }

  private resolveRiskLevel(data?: Record<string, unknown>): string {
    const riskLevel: string = data?.risk_level as string;
    const defaultLevel = this.modelData.riskLevelConfig.defaultLevel;

    if (!riskLevel) {
      return defaultLevel;
    }

    const available = this.modelData.riskLevelConfig.availableLevels;

    if (!available.includes(riskLevel)) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_PARAMETER_VALUE,
        'Invalid risk level',
        `Invalid risk level: '${riskLevel}'. Must be one of: ${available.join(', ')}`,
      );
    }

    return riskLevel;
  }
}

/**
 * Deterministic JSON serialization with sorted object keys.
 * Ensures consistent hash computation across JS environments.
 */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return '[' + value.map((item) => stableStringify(item)).join(',') + ']';
  }

  const sortedKeys = Object.keys(value).sort((a, b) => a.localeCompare(b));
  const entries = sortedKeys.map(
    (key) =>
      JSON.stringify(key) +
      ':' +
      stableStringify((value as Record<string, unknown>)[key]),
  );
  return '{' + entries.join(',') + '}';
}

function deepFreeze<T extends object>(obj: T): Readonly<T> {
  Object.freeze(obj);
  for (const value of Object.values(obj)) {
    if (
      value !== null &&
      typeof value === 'object' &&
      !Object.isFrozen(value)
    ) {
      deepFreeze(value);
    }
  }
  return obj;
}
