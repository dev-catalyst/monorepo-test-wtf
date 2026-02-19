import { PrismaClient } from '@wtfstudios/db-client-league-management';

import { API } from '../support/helpers/axios';
import { encryptGameResult } from '../support/helpers/crypto-utils';
import { fakeAggregatorHelper } from '../support/helpers/fake-aggregator-helper';

const prisma = new PrismaClient();

// WTC game ID from GameID enum
const WTC_GAME_ID = '0199044e-f4b4-7732-96c5-e7ecb6fa011b';

const TEST_MERCHANT_ID = `test-merchant-settle-${Date.now()}`;
const TEST_PLAYER_ID = `test-player-settle-${Date.now()}`;

// Must match the service's GAME_RESULT_ENCRYPTION_KEY env var
const ENCRYPTION_KEY =
  process.env.GAME_RESULT_ENCRYPTION_KEY || 'OKGkUWqYTp9bOUiz';

let settleRoundId: string;
let settleSessionId: string;

describe('[POST /game-rounds/settle]', () => {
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

    // Full flow: place bet → start game
    settleSessionId = `test-session-settle-${Date.now()}`;
    await fakeAggregatorHelper.setSessionBalance(settleSessionId, 10000);

    const betRes = await API.post('/game-rounds/bet', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      sessionId: settleSessionId,
      playerId: TEST_PLAYER_ID,
      payload: {
        betAmount: 100,
        betType: 'standard',
      },
    });

    settleRoundId = betRes.data.roundId;

    await API.post('/game-rounds/start', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      userId: TEST_PLAYER_ID,
      sessionId: settleSessionId,
      roundId: settleRoundId,
    });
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

  it('should settle a game round successfully', async () => {
    const gameResult = JSON.stringify({
      selectedAnimal: 'chicken',
      positions: { chicken: 1, duck: 2, goose: 3, pig: 4 },
      gamesCount: 1,
      firstPlaces: 0,
      secondPlaces: 0,
      thirdPlaces: 0,
    });

    const encryptedPayload = encryptGameResult(ENCRYPTION_KEY, gameResult);

    const res = await API.post('/game-rounds/settle', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      userId: TEST_PLAYER_ID,
      sessionId: settleSessionId,
      roundId: settleRoundId,
      payload: encryptedPayload,
    });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('transactionId');
    expect(res.data).toHaveProperty('roundId', settleRoundId);
    expect(res.data).toHaveProperty('gamePrize');
    expect(res.data.gamePrize).toHaveProperty('jackpotWon');
    expect(res.data.gamePrize).toHaveProperty('jackpotAmount');
    expect(res.data.gamePrize).toHaveProperty('regularPrize');
  });

  it('should return 400 when required fields are missing', async () => {
    const res = await API.post('/game-rounds/settle', {
      merchantId: TEST_MERCHANT_ID,
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 when round does not exist', async () => {
    const gameResult = JSON.stringify({ position: 1 });
    const encryptedPayload = encryptGameResult(ENCRYPTION_KEY, gameResult);

    const res = await API.post('/game-rounds/settle', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      userId: TEST_PLAYER_ID,
      sessionId: settleSessionId,
      roundId: 'non-existent-round',
      payload: encryptedPayload,
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 when round is not in STARTED status', async () => {
    // Create a new round but don't start it (stays in CREATED)
    const sessionId = `test-session-nostart-${Date.now()}`;
    await fakeAggregatorHelper.setSessionBalance(sessionId, 10000);

    const betRes = await API.post('/game-rounds/bet', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      sessionId,
      playerId: TEST_PLAYER_ID,
      payload: {
        betAmount: 50,
        betType: 'standard',
      },
    });

    const gameResult = JSON.stringify({
      selectedAnimal: 'chicken',
      positions: { chicken: 1, duck: 2, goose: 3, pig: 4 },
      gamesCount: 1,
      firstPlaces: 0,
      secondPlaces: 0,
      thirdPlaces: 0,
    });
    const encryptedPayload = encryptGameResult(ENCRYPTION_KEY, gameResult);

    const res = await API.post('/game-rounds/settle', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      userId: TEST_PLAYER_ID,
      sessionId,
      roundId: betRes.data.roundId,
      payload: encryptedPayload,
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 when payload is invalid', async () => {
    const res = await API.post('/game-rounds/settle', {
      merchantId: TEST_MERCHANT_ID,
      gameId: WTC_GAME_ID,
      userId: TEST_PLAYER_ID,
      sessionId: settleSessionId,
      roundId: settleRoundId,
      payload: 'invalid-not-encrypted',
    }).catch((e) => e.response);

    expect(res).toBeDefined();
    expect(res.status).toBe(400);
  });
});
