import axios from 'axios';

const FAKE_AGGREGATOR_PORT = 1180;
const baseURL = `http://localhost:${FAKE_AGGREGATOR_PORT}`;

const client = axios.create({ baseURL, timeout: 5000 });

export const fakeAggregatorHelper = {
  async reset(): Promise<void> {
    await client.post('/test-config', { action: 'reset' });
  },

  async setSessionBalance(sessionId: string, balance: number): Promise<void> {
    await client.post('/test-config', {
      action: 'setSessionBalance',
      sessionId,
      balance,
    });
  },

  async simulateError(
    errorType:
      | 'INSUFFICIENT_FUNDS'
      | 'INTERNAL_ERROR'
      | 'INVALID_SESSION'
      | null,
  ): Promise<void> {
    await client.post('/test-config', {
      action: 'simulateError',
      errorType,
    });
  },

  async simulateDelay(delayMs: number): Promise<void> {
    await client.post('/test-config', {
      action: 'simulateDelay',
      delayMs,
    });
  },

  async getTestState(sessionId?: string): Promise<{
    sessionId?: string;
    balance?: number;
    transactionCount?: number;
    transactions?: unknown[];
  }> {
    const params = sessionId ? { sessionId } : {};
    const res = await client.get('/test-state', { params });
    return res.data;
  },

  async isHealthy(): Promise<boolean> {
    try {
      const res = await client.get('/health');
      return res.data?.status === 'ok';
    } catch {
      return false;
    }
  },
};
