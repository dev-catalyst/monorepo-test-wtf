import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';
import { fakeAggregatorHelper } from '../../support/helpers/fake-aggregator-helper';

function validSessionData(overrides?: Record<string, string>) {
  return {
    currency: 'USD',
    game_id: 'test-game-1',
    player_id: `player-auth-${Date.now()}`,
    merchant_id: 'test-merchant-1',
    session_id: `session-auth-${Date.now()}`,
    ...overrides,
  };
}

describe('[POST /wallet/authenticate]', () => {
  beforeEach(async () => {
    await fakeAggregatorHelper.reset();
  });

  it('should authenticate with a valid session hash', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    const res = await API.post('/wallet/authenticate', { hash });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('currency', sessionData.currency);
    expect(res.data).toHaveProperty('session_id', sessionData.session_id);
  });

  it('should return latest_round when a round exists', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    // Create a round by placing a bet first
    const playRes = await API.post('/wallet/play', { hash, amount: 10 });
    expect(playRes.status).toBe(201);

    // Now authenticate — should include latest_round
    const res = await API.post('/wallet/authenticate', { hash });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('currency', sessionData.currency);
    expect(res.data).toHaveProperty('session_id', sessionData.session_id);
    expect(res.data).toHaveProperty('latest_round');
    expect(res.data.latest_round).toHaveProperty('round_id');
    expect(res.data.latest_round).toHaveProperty('status', 'WAGERED');
    expect(res.data.latest_round).toHaveProperty('bet_amount');
    expect(res.data.latest_round).toHaveProperty('win_amount');
    expect(res.data.latest_round).toHaveProperty('is_round_closed');
  });

  it('should return 400 when hash is missing', async () => {
    try {
      await API.post('/wallet/authenticate', {});
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return 400 when hash is empty string', async () => {
    try {
      await API.post('/wallet/authenticate', { hash: '' });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return error when hash is invalid/tampered', async () => {
    try {
      await API.post('/wallet/authenticate', {
        hash: 'invalid-not-a-real-hash-value',
      });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBeGreaterThanOrEqual(400);
    }
  });
});
