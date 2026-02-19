/**
 * Fake Aggregator API Service for E2E Testing
 *
 * Simulates the Game Aggregator that responds to League Management calls.
 * Handles: BALANCE, BET, WIN actions.
 */

export interface AggregatorBalanceRequest {
  action: 'BALANCE';
  session_id: string;
}

export interface AggregatorBetRequest {
  action: 'BET';
  amount: number;
  session_id: string;
  round_id?: string;
}

export interface AggregatorWinRequest {
  action: 'WIN';
  amount: number;
  session_id: string;
  round_id?: string;
}

export type AggregatorRequest =
  | AggregatorBalanceRequest
  | AggregatorBetRequest
  | AggregatorWinRequest;

export interface AggregatorCommonResponse {
  status: 'success' | 'error';
  error_code?: string;
  error_description?: string;
}

export interface AggregatorBalanceResponse extends AggregatorCommonResponse {
  balance: number;
}

export interface AggregatorBetResponse extends AggregatorCommonResponse {
  balance?: number;
  transaction_id?: string;
  round_id?: string;
}

export interface AggregatorWinResponse extends AggregatorCommonResponse {
  balance: number;
  transaction_id: string;
  round_id: string;
}

export type AggregatorResponse =
  | AggregatorBalanceResponse
  | AggregatorBetResponse
  | AggregatorWinResponse;

export class FakeAggregatorAPI {
  private sessionBalances: Map<string, number> = new Map();
  private transactionHistory: Map<string, AggregatorRequest[]> = new Map();
  private defaultBalance: number;
  private enableErrorSimulation = false;
  private errorType:
    | 'INSUFFICIENT_FUNDS'
    | 'INTERNAL_ERROR'
    | 'INVALID_SESSION'
    | null = null;

  constructor(defaultBalance = 10000) {
    this.defaultBalance = defaultBalance;
  }

  setSessionBalance(sessionId: string, balance: number): void {
    this.sessionBalances.set(sessionId, balance);
  }

  getSessionBalance(sessionId: string): number {
    return this.sessionBalances.get(sessionId) ?? this.defaultBalance;
  }

  simulateError(
    errorType:
      | 'INSUFFICIENT_FUNDS'
      | 'INTERNAL_ERROR'
      | 'INVALID_SESSION'
      | null,
  ): void {
    this.enableErrorSimulation = errorType !== null;
    this.errorType = errorType;
  }

  private generateTransactionId(): string {
    return `aggregator-tx-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateRoundId(): string {
    return `round-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private recordTransaction(
    sessionId: string,
    request: AggregatorRequest,
  ): void {
    if (!this.transactionHistory.has(sessionId)) {
      this.transactionHistory.set(sessionId, []);
    }
    this.transactionHistory.get(sessionId)!.push(request);
  }

  async handleBalance(
    request: AggregatorBalanceRequest,
  ): Promise<AggregatorResponse> {
    if (this.enableErrorSimulation && this.errorType === 'INTERNAL_ERROR') {
      return {
        status: 'error',
        error_code: 'INTERNAL_ERROR',
        error_description: 'Internal server error',
        balance: 0,
      };
    }
    if (this.enableErrorSimulation && this.errorType === 'INVALID_SESSION') {
      return {
        status: 'error',
        error_code: 'INVALID_SESSION',
        error_description: 'Session not found or expired',
        balance: 0,
      };
    }
    return {
      status: 'success',
      balance: this.getSessionBalance(request.session_id),
    };
  }

  async handleBet(request: AggregatorBetRequest): Promise<AggregatorResponse> {
    if (this.enableErrorSimulation) {
      if (this.errorType === 'INSUFFICIENT_FUNDS') {
        return {
          status: 'error',
          error_code: 'INSUFFICIENT_FUNDS',
          error_description: 'Insufficient funds for this bet',
        };
      }
      if (this.errorType === 'INTERNAL_ERROR') {
        return {
          status: 'error',
          error_code: 'INTERNAL_ERROR',
          error_description: 'Failed to process bet transaction',
        };
      }
      if (this.errorType === 'INVALID_SESSION') {
        return {
          status: 'error',
          error_code: 'INVALID_SESSION',
          error_description: 'Session not found or expired',
        };
      }
    }

    const currentBalance = this.getSessionBalance(request.session_id);
    if (currentBalance < request.amount) {
      return {
        status: 'error',
        error_code: 'INSUFFICIENT_FUNDS',
        error_description: 'Insufficient funds for this bet',
      };
    }

    const newBalance = currentBalance - request.amount;
    this.setSessionBalance(request.session_id, newBalance);
    this.recordTransaction(request.session_id, request);

    return {
      status: 'success',
      balance: newBalance,
      transaction_id: this.generateTransactionId(),
      round_id: request.round_id || this.generateRoundId(),
    };
  }

  async handleWin(request: AggregatorWinRequest): Promise<AggregatorResponse> {
    if (this.enableErrorSimulation && this.errorType === 'INTERNAL_ERROR') {
      return {
        status: 'error',
        error_code: 'INTERNAL_ERROR',
        error_description: 'Failed to process win transaction',
        balance: 0,
        transaction_id: '',
        round_id: '',
      };
    }
    if (this.enableErrorSimulation && this.errorType === 'INVALID_SESSION') {
      return {
        status: 'error',
        error_code: 'INVALID_SESSION',
        error_description: 'Session not found or expired',
        balance: 0,
        transaction_id: '',
        round_id: '',
      };
    }

    const currentBalance = this.getSessionBalance(request.session_id);
    const newBalance = currentBalance + request.amount;
    this.setSessionBalance(request.session_id, newBalance);
    this.recordTransaction(request.session_id, request);

    return {
      status: 'success',
      balance: newBalance,
      transaction_id: this.generateTransactionId(),
      round_id: request.round_id || this.generateRoundId(),
    };
  }

  async processRequest(
    request: AggregatorRequest,
  ): Promise<AggregatorResponse> {
    switch (request.action) {
      case 'BALANCE':
        return this.handleBalance(request);
      case 'BET':
        return this.handleBet(request);
      case 'WIN':
        return this.handleWin(request);
      default:
        return {
          status: 'error',
          error_code: 'INTERNAL_ERROR',
          error_description: 'Unsupported action',
          balance: 0,
        } as AggregatorBalanceResponse;
    }
  }

  getTransactionHistory(sessionId: string): AggregatorRequest[] {
    return this.transactionHistory.get(sessionId) ?? [];
  }

  reset(): void {
    this.sessionBalances.clear();
    this.transactionHistory.clear();
    this.enableErrorSimulation = false;
    this.errorType = null;
  }
}

export const fakeAggregatorAPI = new FakeAggregatorAPI();
