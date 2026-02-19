import axios from 'axios';

const FAKE_LEGACY_PORT = 1181;
const baseURL = `http://localhost:${FAKE_LEGACY_PORT}`;

const client = axios.create({ baseURL, timeout: 5000 });

export const fakeLegacyHelper = {
  async reset(): Promise<void> {
    await client.post('/test-config', { action: 'reset' });
  },

  async setUser(
    merchantId: string,
    playerId: string,
    walletAddress?: string,
  ): Promise<void> {
    await client.post('/test-config', {
      action: 'setUser',
      merchantId,
      playerId,
      walletAddress,
    });
  },

  async setRaceResult(
    raceId: string,
    result: {
      hasPayoutStatus: boolean;
      winners: Array<{ userId: string; amount: number }>;
    },
  ): Promise<void> {
    await client.post('/test-config', {
      action: 'setRaceResult',
      raceId,
      result: { raceId, ...result },
    });
  },

  async simulateError(
    errorType: 'AUTH_FAILED' | 'BET_FAILED' | 'INTERNAL_ERROR' | null,
  ): Promise<void> {
    await client.post('/test-config', { action: 'simulateError', errorType });
  },

  async getTestState(): Promise<any> {
    const res = await client.get('/test-state');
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
