import axios from 'axios';

import { IntegrationErrorCode } from '@wtfstudios/common';

/**
 * Helper functions for interacting with the fake merchant server during E2E tests
 */
export class FakeMerchantHelper {
  private baseUrl: string;

  constructor(baseUrl = 'http://localhost:3001') {
    this.baseUrl = baseUrl;
  }

  /**
   * Reset the fake merchant API state
   */
  async reset(): Promise<void> {
    await axios.post(`${this.baseUrl}/test-config`, {
      action: 'reset',
    });
  }

  /**
   * Set initial balance for a player
   */
  async setPlayerBalance(playerId: string, balance: number): Promise<void> {
    await axios.post(`${this.baseUrl}/test-config`, {
      action: 'setPlayerBalance',
      playerId,
      balance,
    });
  }

  /**
   * Simulate error responses for testing error handling
   */
  async simulateError(errorType: IntegrationErrorCode): Promise<void> {
    await axios.post(`${this.baseUrl}/test-config`, {
      action: 'simulateError',
      errorType,
    });
  }

  /**
   * Get player state from fake merchant API
   */
  async getPlayerState(playerId: string): Promise<{
    playerId: string;
    balance: number;
    transactionCount: number;
    transactions: any[];
  }> {
    const response = await axios.get(`${this.baseUrl}/test-state`, {
      params: { playerId },
    });
    return response.data;
  }

  /**
   * Check if fake merchant server is running
   */
  async isHealthy(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.baseUrl}/health`);
      return response.data.status === 'ok';
    } catch {
      return false;
    }
  }
}

// Export singleton instance for use in tests
export const fakeMerchantHelper = new FakeMerchantHelper();
