import { API } from '../support/helpers/axios';
import { fakeLegacyHelper } from '../support/helpers/fake-legacy-helper';

const TEST_MERCHANT_ID = `test-merchant-user-${Date.now()}`;
const TEST_PLAYER_ID = `test-player-user-${Date.now()}`;
const TEST_WALLET_ADDRESS = '0xTestWallet1234567890';

describe('[GET /live-league-round/user]', () => {
  beforeAll(async () => {
    await fakeLegacyHelper.reset();
    await fakeLegacyHelper.setUser(
      TEST_MERCHANT_ID,
      TEST_PLAYER_ID,
      TEST_WALLET_ADDRESS,
    );
  });

  afterAll(async () => {
    await fakeLegacyHelper.reset();
  });

  it('should return user details with wallet address', async () => {
    const res = await API.get('/live-league-round/user', {
      params: {
        merchantId: TEST_MERCHANT_ID,
        playerId: TEST_PLAYER_ID,
      },
    });

    expect(res.status).toBe(200);
    expect(res.data).toHaveProperty('merchantId', TEST_MERCHANT_ID);
    expect(res.data).toHaveProperty('playerId', TEST_PLAYER_ID);
    expect(res.data).toHaveProperty('walletAddress', TEST_WALLET_ADDRESS);
  });

  it('should return 400 when merchantId is missing', async () => {
    const res = await API.get('/live-league-round/user', {
      params: { playerId: TEST_PLAYER_ID },
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 when playerId is missing', async () => {
    const res = await API.get('/live-league-round/user', {
      params: { merchantId: TEST_MERCHANT_ID },
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return error when authentication fails', async () => {
    // Simulate auth failure so the fake legacy server rejects the request
    await fakeLegacyHelper.simulateError('AUTH_FAILED');

    try {
      const res = await API.get('/live-league-round/user', {
        params: {
          merchantId: 'non-existent-merchant',
          playerId: 'non-existent-player',
        },
      }).catch((e) => e.response);

      expect(res).toBeDefined();
      expect(res.status).toBeGreaterThanOrEqual(400);
    } finally {
      await fakeLegacyHelper.simulateError(null);
    }
  });
});
