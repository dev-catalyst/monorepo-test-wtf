export interface IDemoBalanceService {
  getBalance(sessionId: string): Promise<number | null>;
  setBalance(sessionId: string, balance: number): Promise<void>;
  adjustBalance(sessionId: string, delta: number): Promise<number>;
}
