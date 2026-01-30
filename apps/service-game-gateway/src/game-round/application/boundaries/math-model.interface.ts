export interface GameResult {
  result: number;
  multiplier: number;
}

export interface IMathModelService {
  computeResult(eventType: string, betAmount: number): GameResult;
}
