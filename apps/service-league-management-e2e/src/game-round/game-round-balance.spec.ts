import { API } from '../support/helpers/axios';
import { fakeAggregatorHelper } from '../support/helpers/fake-aggregator-helper';

const TEST_SESSION_ID = `test-session-bal-${Date.now()}`;

describe('[POST /game-rounds/balance]', () => {
  beforeAll(async () => {
    await fakeAggregatorHelper.reset();
    await fakeAggregatorHelper.setSessionBalance(TEST_SESSION_ID, 1000);
  });

  afterAll(async () => {
    await fakeAggregatorHelper.reset();
  });

  it('should return balance and currency', async () => {
    const res = await API.post('/game-rounds/balance', {
      gameSessionId: TEST_SESSION_ID,
    });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('balance');
    expect(res.data).toHaveProperty('currency', 'USD');
    expect(typeof res.data.balance).toBe('number');
  });

  it('should return 400 when gameSessionId is missing', async () => {
    const res = await API.post('/game-rounds/balance', {}).catch(
      (e) => e.response,
    );

    expect(res.status).toBe(400);
  });

  it('should return error when aggregator fails', async () => {
    await fakeAggregatorHelper.simulateError('INTERNAL_ERROR');

    try {
      const res = await API.post('/game-rounds/balance', {
        gameSessionId: TEST_SESSION_ID,
      }).catch((e) => e.response);

      expect(res).toBeDefined();
      expect(res.status).toBeGreaterThanOrEqual(400);
    } finally {
      await fakeAggregatorHelper.simulateError(null);
    }
  });
});
