import { PrismaClient } from '@wtfstudios/db-client-league-management';

import { API } from '../support/helpers/axios';
import { fakeAggregatorHelper } from '../support/helpers/fake-aggregator-helper';

const prisma = new PrismaClient();

// WTC game ID from GameID enum
const WTC_GAME_ID = '0199044e-f4b4-7732-96c5-e7ecb6fa011b';

const TEST_MERCHANT_ID = `test-merchant-start-${Date.now()}`;
const TEST_PLAYER_ID = `test-player-start-${Date.now()}`;

let createdRoundId: string;

describe('[POST /game-rounds/start]', () => {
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

    // Place a bet to create a game round in CREATED status
    const sessionId = `test-session-start-${Date.now()}`;
    await fakeAggregatorHelper.setSessionBalance(sessionId, 10000);

    const betRes = await API.post('/game-rounds/bet', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      sessionId,
      playerId: TEST_PLAYER_ID,
      payload: {
        betAmount: 100,
        betType: 'standard',
      },
    });

    createdRoundId = betRes.data.roundId;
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

  it('should start a game round (CREATED → STARTED)', async () => {
    const res = await API.post('/game-rounds/start', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      userId: TEST_PLAYER_ID,
      sessionId: `test-session-start-${Date.now()}`,
      roundId: createdRoundId,
    });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('id');
    expect(res.data).toHaveProperty('status', 'STARTED');
    expect(res.data).toHaveProperty('updatedAt');
  });

  it('should return 400 when required fields are missing', async () => {
    const res = await API.post('/game-rounds/start', {
      merchantId: TEST_MERCHANT_ID,
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 when roundId is empty', async () => {
    const res = await API.post('/game-rounds/start', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      userId: TEST_PLAYER_ID,
      sessionId: `test-session-empty-${Date.now()}`,
      roundId: '',
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return error when roundId does not exist', async () => {
    const res = await API.post('/game-rounds/start', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      userId: TEST_PLAYER_ID,
      sessionId: `test-session-noexist-${Date.now()}`,
      roundId: 'non-existent-round-id',
    }).catch((e) => e.response);

    expect(res).toBeDefined();
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});
