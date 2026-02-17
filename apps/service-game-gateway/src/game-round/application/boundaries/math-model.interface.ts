export interface GameResult {
  outcome: string;
  result: number;
  multiplier: number;
}

export interface IMathModelService {
  computeResult(
    eventType: string,
    betAmount: number,
    data?: Record<string, unknown>,
  ): GameResult;
}

/**
 * Interface for individual math models that can be registered
 * in the MathModelRegistryService.
 */
export interface IMathModel {
  getEventType(): string;
  play(betAmount: number, data?: Record<string, unknown>): GameResult;
}
