export interface GameResult {
  outcome: string;
  result: number;
  multiplier: number;
}

export interface IMathModelService {
  computeResult(
    eventType: string,
    randomNumbers: number[],
    data?: Record<string, unknown>,
  ): GameResult;

  getRandomNumberCount(eventType: string): number;

  isMultiStep(eventType: string): boolean;

  getMultipliers(eventType: string): Record<string, number[]> | null;
}

/**
 * Interface for individual math models that can be registered
 * in the MathModelRegistryService.
 */
export interface IMathModel {
  /** Number of provably fair random values this model needs per round */
  readonly randomNumberCount: number;

  /** Whether this model supports multi-step rounds (step/cashout flow) */
  readonly isMultiStep: boolean;

  getEventType(): string;
  play(randomNumbers: number[], data?: Record<string, unknown>): GameResult;
  getMultipliersByRiskLevel(): Record<string, number[]>;
}
