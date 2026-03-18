import { RiskLevel } from '@wtfstudios/common';

import { GameClient } from './client';
import { Fetcher } from './fetcher';
import { GameClientError } from './types';

jest.mock('./fetcher');

const TEST_HASH = 'test-hash';
const TEST_URL = 'http://localhost:3000';

const BET_LIMITS = {
  [RiskLevel.LOW]: { min: 0.1, max: 1000 },
  [RiskLevel.MEDIUM]: { min: 0.1, max: 500 },
  [RiskLevel.HIGH]: { min: 0.1, max: 200 },
};

const PLACE_BET_RESPONSE = {
  balance: 100,
  transaction_id: 'tx-1',
  round_id: 'round-1',
};

describe('GameClient', () => {
  let client: GameClient;
  let fetcherPostMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    fetcherPostMock = jest.fn();
    (Fetcher as jest.MockedClass<typeof Fetcher>).prototype.post =
      fetcherPostMock;

    client = new GameClient({ hash: TEST_HASH, url: TEST_URL });
  });

  describe('authenticate()', () => {
    it('should store risk-level-keyed bet limits from response', async () => {
      fetcherPostMock.mockResolvedValue({
        currency: 'USD',
        session_id: 'session-1',
        bet_limits: BET_LIMITS,
      });

      await client.authenticate();

      expect(client.betLimits).toEqual(BET_LIMITS);
    });

    it('should leave betLimits null when response has no bet_limits', async () => {
      fetcherPostMock.mockResolvedValue({
        currency: 'USD',
        session_id: 'session-1',
      });

      await client.authenticate();

      expect(client.betLimits).toBeNull();
    });
  });

  describe('placeBet() validation', () => {
    beforeEach(async () => {
      // Authenticate with bet limits
      fetcherPostMock.mockResolvedValueOnce({
        currency: 'USD',
        session_id: 'session-1',
        bet_limits: BET_LIMITS,
      });
      await client.authenticate();

      // Set up placeBet response for passing cases
      fetcherPostMock.mockResolvedValue(PLACE_BET_RESPONSE);
    });

    it('should throw when amount is below minimum for risk level', async () => {
      await expect(
        client.placeBet({ amount: 0.05, risk_level: RiskLevel.LOW }),
      ).rejects.toThrow(GameClientError);

      await expect(
        client.placeBet({ amount: 0.05, risk_level: RiskLevel.LOW }),
      ).rejects.toThrow(/below minimum 0.1 for the risk level LOW/);
    });

    it('should throw when amount exceeds maximum for risk level', async () => {
      await expect(
        client.placeBet({ amount: 1500, risk_level: RiskLevel.LOW }),
      ).rejects.toThrow(GameClientError);

      await expect(
        client.placeBet({ amount: 1500, risk_level: RiskLevel.LOW }),
      ).rejects.toThrow(/exceeds maximum 1000 for the risk level LOW/);
    });

    it('should use correct limits when risk level changes', async () => {
      // LOW max is 1000 — should pass
      await expect(
        client.placeBet({ amount: 800, risk_level: RiskLevel.LOW }),
      ).resolves.toEqual(PLACE_BET_RESPONSE);

      // HIGH max is 200 — same amount should fail
      await expect(
        client.placeBet({ amount: 800, risk_level: RiskLevel.HIGH }),
      ).rejects.toThrow(/exceeds maximum 200 for the risk level HIGH/);
    });

    it('should pass through when risk level has no matching limits', async () => {
      // Authenticate with only LOW limits
      fetcherPostMock.mockReset();
      fetcherPostMock.mockResolvedValueOnce({
        currency: 'USD',
        session_id: 'session-1',
        bet_limits: { [RiskLevel.LOW]: { min: 0.1, max: 1000 } },
      });

      const freshClient = new GameClient({ hash: TEST_HASH, url: TEST_URL });
      await freshClient.authenticate();

      fetcherPostMock.mockResolvedValue(PLACE_BET_RESPONSE);

      // MEDIUM has no limits defined — should pass through
      await expect(
        freshClient.placeBet({ amount: 9999, risk_level: RiskLevel.MEDIUM }),
      ).resolves.toEqual(PLACE_BET_RESPONSE);
    });

    it('should pass through when no bet limits are set (backward compat)', async () => {
      // Authenticate without bet limits
      fetcherPostMock.mockReset();
      fetcherPostMock.mockResolvedValueOnce({
        currency: 'USD',
        session_id: 'session-1',
      });

      const freshClient = new GameClient({ hash: TEST_HASH, url: TEST_URL });
      await freshClient.authenticate();

      fetcherPostMock.mockResolvedValue(PLACE_BET_RESPONSE);

      await expect(
        freshClient.placeBet({ amount: 999999, risk_level: RiskLevel.HIGH }),
      ).resolves.toEqual(PLACE_BET_RESPONSE);
    });

    it('should pass through when no risk level is provided in payload', async () => {
      await expect(client.placeBet({ amount: 999999 })).resolves.toEqual(
        PLACE_BET_RESPONSE,
      );
    });
  });
});
