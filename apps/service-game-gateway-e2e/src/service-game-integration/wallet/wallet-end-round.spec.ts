import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';
import { fakeAggregatorHelper } from '../../support/helpers/fake-aggregator-helper';

function validSessionData(overrides?: Record<string, string>) {
  return {
    currency: 'USD',
    game_id: 'test-game-1',
    player_id: `player-end-${Date.now()}`,
    merchant_id: 'test-merchant-1',
    session_id: `session-end-${Date.now()}`,
    ...overrides,
  };
}

async function createRound(hash: string, amount = 10) {
  const res = await API.post('/wallet/play', { hash, amount });
  return res.data;
}

describe('[POST /wallet/end-round]', () => {
  beforeEach(async () => {
    await fakeAggregatorHelper.reset();
  });

  it('should end a round successfully', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    const playData = await createRound(hash);

    const res = await API.post('/wallet/end-round', {
      hash,
      round_id: playData.round_id,
    });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('balance');
    expect(res.data).toHaveProperty('transaction_id');
    expect(res.data).toHaveProperty('round_id', playData.round_id);
    expect(res.data).toHaveProperty('win_amount');
    expect(typeof res.data.balance).toBe('number');
    expect(typeof res.data.transaction_id).toBe('string');
  });

  it('should return 400 when round_id is missing', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    try {
      await API.post('/wallet/end-round', { hash });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return 400 when hash is missing', async () => {
    try {
      await API.post('/wallet/end-round', { round_id: 'some-round-id' });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return error when round does not exist', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    try {
      await API.post('/wallet/end-round', {
        hash,
        round_id: 'non-existent-round-id',
      });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBeGreaterThanOrEqual(400);
    }
  });

  it('should succeed when aggregator responds slowly (no transaction timeout)', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    const playData = await createRound(hash);

    // Simulate a slow aggregator (6s delay).
    // Before the fix, the HTTP call happened inside a 10s Prisma
    // transaction, so a slow aggregator would cause the transaction
    // to expire and the subsequent DB update to fail with
    // "Transaction not found" (SERVICE-GAME-GATEWAY-6).
    // After the fix, the HTTP call runs before the transaction starts,
    // so only fast DB operations are inside the transaction window.
    await fakeAggregatorHelper.simulateDelay(6000);

    const res = await API.post('/wallet/end-round', {
      hash,
      round_id: playData.round_id,
    });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('balance');
    expect(res.data).toHaveProperty('transaction_id');
    expect(res.data).toHaveProperty('round_id', playData.round_id);
    expect(res.data).toHaveProperty('win_amount');
  }, 15_000);

  it('should return error when ending an already completed round', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    const playData = await createRound(hash);

    // End round first time — should succeed
    await API.post('/wallet/end-round', {
      hash,
      round_id: playData.round_id,
    });

    // End round second time — should fail (status is COMPLETED, not WAGERED)
    try {
      await API.post('/wallet/end-round', {
        hash,
        round_id: playData.round_id,
      });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBeGreaterThanOrEqual(400);
    }
  });
});
