import { PrismaClient } from '@wtfstudios/db-client-league-management';

import { API } from '../support/helpers/axios';
import { fakeAggregatorHelper } from '../support/helpers/fake-aggregator-helper';
import { fakeLegacyHelper } from '../support/helpers/fake-legacy-helper';

const prisma = new PrismaClient();

// LIVE game ID from GameID enum
const LIVE_GAME_ID = '019a5867-fb58-7b6f-b0b1-a14718db3085';

const TEST_MERCHANT_ID = `test-merchant-llbet-${Date.now()}`;
const TEST_SESSION_ID = `test-session-llbet-${Date.now()}`;
const TEST_PLAYER_ID = `test-player-llbet-${Date.now()}`;
const TEST_RACE_ID = `test-race-llbet-${Date.now()}`;

describe('[POST /live-league-round/bet]', () => {
  beforeAll(async () => {
    await fakeAggregatorHelper.reset();
    await fakeLegacyHelper.reset();

    await fakeAggregatorHelper.setSessionBalance(TEST_SESSION_ID, 10000);
    await fakeLegacyHelper.setUser(TEST_MERCHANT_ID, TEST_PLAYER_ID);
  });

  afterAll(async () => {
    await prisma.liveLeagueRound.deleteMany({
      where: { merchant_id: TEST_MERCHANT_ID },
    });
    await prisma.$disconnect();
    await fakeAggregatorHelper.reset();
    await fakeLegacyHelper.reset();
  });

  it('should place a live league bet successfully', async () => {
    const res = await API.post('/live-league-round/bet', {
      merchantId: TEST_MERCHANT_ID,
      gameId: LIVE_GAME_ID,
      sessionId: TEST_SESSION_ID,
      playerId: TEST_PLAYER_ID,
      payload: {
        raceId: TEST_RACE_ID,
        selectedOptionId: 1,
        gameSlug: 'horse-race',
        betAmount: 100,
      },
    });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('roundId');
    expect(res.data).toHaveProperty('amount', 100);
  });

  it('should return 400 when betAmount is 0', async () => {
    const res = await API.post('/live-league-round/bet', {
      merchantId: TEST_MERCHANT_ID,
      gameId: LIVE_GAME_ID,
      sessionId: `test-session-zero-${Date.now()}`,
      playerId: TEST_PLAYER_ID,
      payload: {
        raceId: TEST_RACE_ID,
        selectedOptionId: 1,
        gameSlug: 'horse-race',
        betAmount: 0,
      },
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 when required fields are missing', async () => {
    const res = await API.post('/live-league-round/bet', {
      merchantId: TEST_MERCHANT_ID,
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 when aggregator fails', async () => {
    const sessionId = `test-session-agerr-${Date.now()}`;
    await fakeAggregatorHelper.setSessionBalance(sessionId, 10000);
    await fakeAggregatorHelper.simulateError('INTERNAL_ERROR');

    try {
      const res = await API.post('/live-league-round/bet', {
        merchantId: TEST_MERCHANT_ID,
        gameId: LIVE_GAME_ID,
        sessionId,
        playerId: TEST_PLAYER_ID,
        payload: {
          raceId: TEST_RACE_ID,
          selectedOptionId: 1,
          gameSlug: 'horse-race',
          betAmount: 100,
        },
      }).catch((e) => e.response);

      expect(res.status).toBe(400);
    } finally {
      await fakeAggregatorHelper.simulateError(null);
    }
  });
});
