import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';
import { fakeAggregatorHelper } from '../../support/helpers/fake-aggregator-helper';

function validSessionData(overrides?: Record<string, string>) {
  return {
    currency: 'USD',
    game_id: 'test-game-1',
    player_id: `player-bal-${Date.now()}`,
    merchant_id: 'test-merchant-1',
    session_id: `session-bal-${Date.now()}`,
    ...overrides,
  };
}

describe('[GET /wallet/balance]', () => {
  beforeEach(async () => {
    await fakeAggregatorHelper.reset();
  });

  it('should return balance for a valid session', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    const res = await API.get('/wallet/balance', {
      params: { hash },
    });

    expect(res.status).toBe(200);
    expect(res.data).toHaveProperty('balance');
    expect(typeof res.data.balance).toBe('number');
    // Default fake aggregator balance is 10000
    expect(res.data.balance).toBe(10000);
  });

  it('should return custom balance when set', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    await fakeAggregatorHelper.setSessionBalance(sessionData.session_id, 5000);

    const res = await API.get('/wallet/balance', {
      params: { hash },
    });

    expect(res.status).toBe(200);
    expect(res.data.balance).toBe(5000);
  });

  it('should return 400 when hash is missing', async () => {
    try {
      await API.get('/wallet/balance');
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return error when hash is invalid', async () => {
    try {
      await API.get('/wallet/balance', {
        params: { hash: 'invalid-hash' },
      });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBeGreaterThanOrEqual(400);
    }
  });

  it('should return error when aggregator returns error', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    await fakeAggregatorHelper.simulateError('INTERNAL_ERROR');

    try {
      await API.get('/wallet/balance', {
        params: { hash },
      });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBeGreaterThanOrEqual(400);
    }
  });
});
