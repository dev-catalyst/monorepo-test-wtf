import { PrismaClient } from '@wtfstudios/db-client-league-management';

import { API } from '../support/helpers/axios';
import { fakeAggregatorHelper } from '../support/helpers/fake-aggregator-helper';

const prisma = new PrismaClient();

// WTC game ID from GameID enum
const WTC_GAME_ID = '0199044e-f4b4-7732-96c5-e7ecb6fa011b';

const TEST_MERCHANT_ID = `test-merchant-bet-${Date.now()}`;
const TEST_SESSION_ID = `test-session-bet-${Date.now()}`;
const TEST_PLAYER_ID = `test-player-bet-${Date.now()}`;

describe('[POST /game-rounds/bet]', () => {
  beforeAll(async () => {
    // Seed prize pool and jackpot pool
    await prisma.prizePool.create({
      data: {
        merchant_id: TEST_MERCHANT_ID,
        game_id: WTC_GAME_ID,
        balance: 5000,
        is_active: true,
      },
    });
    await prisma.jackpotPool.create({
      data: {
        merchant_id: TEST_MERCHANT_ID,
        game_id: WTC_GAME_ID,
        balance: 1000,
        is_active: true,
      },
    });

    await fakeAggregatorHelper.reset();
    await fakeAggregatorHelper.setSessionBalance(TEST_SESSION_ID, 10000);
  });

  afterAll(async () => {
    await prisma.gameRound.deleteMany({
      where: { merchant_id: TEST_MERCHANT_ID },
    });
    await prisma.prizePool.deleteMany({
      where: { merchant_id: TEST_MERCHANT_ID },
    });
    await prisma.jackpotPool.deleteMany({
      where: { merchant_id: TEST_MERCHANT_ID },
    });
    await prisma.$disconnect();
    await fakeAggregatorHelper.reset();
  });

  it('should place a bet successfully', async () => {
    const res = await API.post('/game-rounds/bet', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      sessionId: TEST_SESSION_ID,
      playerId: TEST_PLAYER_ID,
      payload: {
        betAmount: 100,
        betType: 'standard',
      },
    });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('roundId');
    expect(res.data).toHaveProperty('amount', 100);
    expect(res.data).toHaveProperty('gameDifficulty');
  });

  it('should return existing round for same session (idempotent)', async () => {
    const sessionId = `test-session-idem-${Date.now()}`;
    await fakeAggregatorHelper.setSessionBalance(sessionId, 10000);

    const first = await API.post('/game-rounds/bet', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      sessionId,
      playerId: TEST_PLAYER_ID,
      payload: {
        betAmount: 50,
        betType: 'standard',
      },
    });

    const second = await API.post('/game-rounds/bet', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      sessionId,
      playerId: TEST_PLAYER_ID,
      payload: {
        betAmount: 50,
        betType: 'standard',
      },
    });

    expect(first.data.roundId).toBe(second.data.roundId);
  });

  it('should return 400 when betAmount is 0', async () => {
    const res = await API.post('/game-rounds/bet', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      sessionId: `test-session-zero-${Date.now()}`,
      playerId: TEST_PLAYER_ID,
      payload: {
        betAmount: 0,
        betType: 'standard',
      },
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 when required fields are missing', async () => {
    const res = await API.post('/game-rounds/bet', {
      merchantId: TEST_MERCHANT_ID,
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 for unsupported gameId', async () => {
    const sessionId = `test-session-unsup-${Date.now()}`;
    await fakeAggregatorHelper.setSessionBalance(sessionId, 10000);

    const res = await API.post('/game-rounds/bet', {
      merchantId: TEST_MERCHANT_ID,
      gameId: 'unsupported-game-id',
      sessionId,
      playerId: TEST_PLAYER_ID,
      payload: {
        betAmount: 100,
        betType: 'standard',
      },
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 when aggregator fails', async () => {
    const sessionId = `test-session-agerr-${Date.now()}`;
    await fakeAggregatorHelper.setSessionBalance(sessionId, 10000);
    await fakeAggregatorHelper.simulateError('INTERNAL_ERROR');

    try {
      const res = await API.post('/game-rounds/bet', {
        merchantId: TEST_MERCHANT_ID,
        gameId: WTC_GAME_ID,
        sessionId,
        playerId: TEST_PLAYER_ID,
        payload: {
          betAmount: 100,
          betType: 'standard',
        },
      }).catch((e) => e.response);

      expect(res.status).toBe(400);
    } finally {
      await fakeAggregatorHelper.simulateError(null);
    }
  });
});
