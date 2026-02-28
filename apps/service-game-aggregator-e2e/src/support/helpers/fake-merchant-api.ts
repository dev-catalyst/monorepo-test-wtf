/**
 * Fake Merchant API Service
 *
 * This service simulates a real merchant API that responds to Game Aggregator calls
 * based on the merchant API specification. It handles the 4 main actions:
 * - BALANCE: Retrieve player balance
 * - BET: Process bet transactions
 * - WIN: Process win transactions
 * - REFUND: Process refund transactions
 */

export interface MerchantBalanceRequest {
  action: 'BALANCE';
  currency: string;
  player_id: string;
  session_id: string;
}

export interface MerchantBetRequest {
  action: 'BET';
  amount: number;
  currency: string;
  game_id: string;
  is_round_closed: boolean;
  player_id: string;
  round_id: string;
  session_id: string;
  transaction_id: string;
}

export interface MerchantWinRequest {
  action: 'WIN';
  amount: number;
  currency: string;
  game_id: string;
  is_round_closed: boolean;
  player_id: string;
  round_id: string;
  session_id: string;
  transaction_id: string;
}

export interface MerchantRefundRequest {
  action: 'REFUND';
  amount: number;
  currency: string;
  game_id: string;
  player_id: string;
  round_id: string;
  session_id: string;
  transaction_id: string;
}

export type MerchantRequest =
  | MerchantBalanceRequest
  | MerchantBetRequest
  | MerchantWinRequest
  | MerchantRefundRequest;

export interface MerchantBalanceResponse {
  balance: number;
}

export interface MerchantTransactionResponse {
  balance: number;
  transaction_id: string;
}

export interface MerchantErrorResponse {
  error_code: string;
  error_description: string;
}

export type MerchantResponse =
  | MerchantBalanceResponse
  | MerchantTransactionResponse
  | MerchantErrorResponse;

/**
 * Fake Merchant API implementation for testing
 */
export class FakeMerchantAPI {
  private playerBalances: Map<string, number> = new Map();
  private transactionHistory: Map<string, MerchantRequest[]> = new Map();
  private defaultBalance: number;
  private enableErrorSimulation = false;
  private errorType: 'INSUFFICIENT_FUNDS' | 'INTERNAL_ERROR' | null = null;

  constructor(defaultBalance = 1000) {
    this.defaultBalance = defaultBalance;
  }

  /**
   * Set initial balance for a player
   */
  setPlayerBalance(playerId: string, balance: number): void {
    this.playerBalances.set(playerId, balance);
  }

  /**
   * Get player's current balance
   */
  getPlayerBalance(playerId: string): number {
    return this.playerBalances.get(playerId) ?? this.defaultBalance;
  }

  /**
   * Enable error simulation for testing error handling
   */
  simulateError(
    errorType: 'INSUFFICIENT_FUNDS' | 'INTERNAL_ERROR' | null,
  ): void {
    this.enableErrorSimulation = errorType !== null;
    this.errorType = errorType;
  }

  /**
   * Generate unique transaction ID
   */
  private generateTransactionId(): string {
    return `merchant-tx-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Record transaction in history
   */
  private recordTransaction(playerId: string, request: MerchantRequest): void {
    if (!this.transactionHistory.has(playerId)) {
      this.transactionHistory.set(playerId, []);
    }
    this.transactionHistory.get(playerId)?.push(request);
  }

  /**
   * Handle BALANCE action
   */
  async handleBalance(
    request: MerchantBalanceRequest,
  ): Promise<MerchantResponse> {
    if (this.enableErrorSimulation && this.errorType === 'INTERNAL_ERROR') {
      return {
        error_code: 'INTERNAL_ERROR',
        error_description: 'Database connection failed',
      };
    }

    const balance = this.getPlayerBalance(request.player_id);

    return {
      balance,
    };
  }

  /**
   * Handle BET action
   */
  async handleBet(request: MerchantBetRequest): Promise<MerchantResponse> {
    if (this.enableErrorSimulation) {
      if (this.errorType === 'INSUFFICIENT_FUNDS') {
        return {
          error_code: 'INSUFFICIENT_FUNDS',
          error_description: 'Player has insufficient funds for this bet',
        };
      }
      if (this.errorType === 'INTERNAL_ERROR') {
        return {
          error_code: 'INTERNAL_ERROR',
          error_description: 'Failed to process bet transaction',
        };
      }
    }

    const currentBalance = this.getPlayerBalance(request.player_id);

    // Check insufficient funds (unless we're testing edge cases)
    if (currentBalance < request.amount && !this.enableErrorSimulation) {
      return {
        error_code: 'INSUFFICIENT_FUNDS',
        error_description: 'Player has insufficient funds for this bet',
      };
    }

    const newBalance = currentBalance - request.amount;
    this.setPlayerBalance(request.player_id, newBalance);
    this.recordTransaction(request.player_id, request);

    return {
      balance: newBalance,
      transaction_id: this.generateTransactionId(),
    };
  }

  /**
   * Handle WIN action
   */
  async handleWin(request: MerchantWinRequest): Promise<MerchantResponse> {
    if (this.enableErrorSimulation && this.errorType === 'INTERNAL_ERROR') {
      return {
        error_code: 'INTERNAL_ERROR',
        error_description: 'Failed to process win transaction',
      };
    }

    const currentBalance = this.getPlayerBalance(request.player_id);
    const newBalance = currentBalance + request.amount;

    this.setPlayerBalance(request.player_id, newBalance);
    this.recordTransaction(request.player_id, request);

    return {
      balance: newBalance,
      transaction_id: this.generateTransactionId(),
    };
  }

  /**
   * Handle REFUND action
   */
  async handleRefund(
    request: MerchantRefundRequest,
  ): Promise<MerchantResponse> {
    if (this.enableErrorSimulation && this.errorType === 'INTERNAL_ERROR') {
      return {
        error_code: 'INTERNAL_ERROR',
        error_description: 'Failed to process refund transaction',
      };
    }

    const currentBalance = this.getPlayerBalance(request.player_id);
    const newBalance = currentBalance + request.amount;

    this.setPlayerBalance(request.player_id, newBalance);
    this.recordTransaction(request.player_id, request);

    return {
      balance: newBalance,
      transaction_id: this.generateTransactionId(),
    };
  }

  /**
   * Main entry point to process merchant requests
   */
  async processRequest(request: MerchantRequest): Promise<MerchantResponse> {
    switch (request.action) {
      case 'BALANCE':
        return this.handleBalance(request);
      case 'BET':
        return this.handleBet(request);
      case 'WIN':
        return this.handleWin(request);
      case 'REFUND':
        return this.handleRefund(request);
      default:
        return {
          error_code: 'INTERNAL_ERROR',
          error_description: 'Unsupported action',
        };
    }
  }

  /**
   * Get transaction history for a player (useful for testing)
   */
  getTransactionHistory(playerId: string): MerchantRequest[] {
    return this.transactionHistory.get(playerId) ?? [];
  }

  /**
   * Reset all data (useful for test cleanup)
   */
  reset(): void {
    this.playerBalances.clear();
    this.transactionHistory.clear();
    this.enableErrorSimulation = false;
    this.errorType = null;
  }

  /**
   * Mock Express.js middleware for testing
   * This can be used to create an actual HTTP server for integration testing
   */
  createMockEndpoint() {
    return async (req: any, res: any) => {
      try {
        const response = await this.processRequest(req.body);
        res.status(200).json(response);
      } catch (error) {
        res.status(200).json({
          error_code: 'INTERNAL_ERROR',
          error_description: 'Internal server error',
        });
      }
    };
  }
}

// Export singleton instance for tests
export const fakeMerchantAPI = new FakeMerchantAPI();
