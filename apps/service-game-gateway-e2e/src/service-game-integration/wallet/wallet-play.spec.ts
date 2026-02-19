import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';
import { fakeAggregatorHelper } from '../../support/helpers/fake-aggregator-helper';

function validSessionData(overrides?: Record<string, string>) {
  return {
    currency: 'USD',
    game_id: 'test-game-1',
    player_id: `player-play-${Date.now()}`,
    merchant_id: 'test-merchant-1',
    session_id: `session-play-${Date.now()}`,
    ...overrides,
  };
}

describe('[POST /wallet/play]', () => {
  beforeEach(async () => {
    await fakeAggregatorHelper.reset();
  });

  it('should place a bet successfully', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    const res = await API.post('/wallet/play', { hash, amount: 50 });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('balance');
    expect(res.data).toHaveProperty('transaction_id');
    expect(res.data).toHaveProperty('round_id');
    expect(typeof res.data.balance).toBe('number');
    expect(typeof res.data.transaction_id).toBe('string');
    expect(typeof res.data.round_id).toBe('string');
  });

  it('should accept decimal bet amounts', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    const res = await API.post('/wallet/play', { hash, amount: 0.5 });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('balance');
    expect(res.data).toHaveProperty('round_id');
  });

  it('should deduct balance after bet', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);
    const betAmount = 100;

    await fakeAggregatorHelper.setSessionBalance(sessionData.session_id, 10000);

    const res = await API.post('/wallet/play', { hash, amount: betAmount });

    expect(res.status).toBe(201);
    expect(res.data.balance).toBe(10000 - betAmount);
  });

  it('should return 400 when amount is missing', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    try {
      await API.post('/wallet/play', { hash });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return 400 when amount is zero', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    try {
      await API.post('/wallet/play', { hash, amount: 0 });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return 400 when amount is negative', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    try {
      await API.post('/wallet/play', { hash, amount: -5 });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return 400 when hash is missing', async () => {
    try {
      await API.post('/wallet/play', { amount: 50 });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return error when aggregator reports insufficient funds', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    await fakeAggregatorHelper.setSessionBalance(sessionData.session_id, 1);

    try {
      await API.post('/wallet/play', { hash, amount: 1000 });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBeGreaterThanOrEqual(400);
    }
  });
});
