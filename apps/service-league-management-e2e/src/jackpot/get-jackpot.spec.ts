import { PrismaClient } from '@wtfstudios/db-client-league-management';

import { API } from '../support/helpers/axios';

const prisma = new PrismaClient();

const TEST_MERCHANT_ID = `test-merchant-jp-${Date.now()}`;
const TEST_GAME_ID = `test-game-jp-${Date.now()}`;
let testJackpotId: string;

describe('[GET /jackpots]', () => {
  beforeAll(async () => {
    // Seed a jackpot pool for testing
    const jackpot = await prisma.jackpotPool.create({
      data: {
        merchant_id: TEST_MERCHANT_ID,
        game_id: TEST_GAME_ID,
        balance: 500,
        is_active: true,
      },
    });
    testJackpotId = jackpot.id;
  });

  afterAll(async () => {
    await prisma.jackpotPool.deleteMany({
      where: { merchant_id: TEST_MERCHANT_ID },
    });
    await prisma.$disconnect();
  });

  it('should return jackpot pool details', async () => {
    const res = await API.get('/jackpots', {
      params: { merchantId: TEST_MERCHANT_ID, gameId: TEST_GAME_ID },
    });

    expect(res.status).toBe(200);
    expect(res.data).toHaveProperty('id', testJackpotId);
    expect(res.data).toHaveProperty('merchantId', TEST_MERCHANT_ID);
    expect(res.data).toHaveProperty('gameId', TEST_GAME_ID);
    expect(res.data).toHaveProperty('isActive', true);
    expect(res.data).toHaveProperty('balance');
    expect(typeof res.data.balance).toBe('number');
  });

  it('should return 400 when merchantId is missing', async () => {
    const res = await API.get('/jackpots', {
      params: { gameId: TEST_GAME_ID },
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should return 400 when gameId is missing', async () => {
    const res = await API.get('/jackpots', {
      params: { merchantId: TEST_MERCHANT_ID },
    }).catch((e) => e.response);

    expect(res.status).toBe(400);
  });

  it('should auto-create jackpot pool for new merchant/game', async () => {
    const newMerchantId = `test-merchant-new-${Date.now()}`;
    const newGameId = `test-game-new-${Date.now()}`;

    const res = await API.get('/jackpots', {
      params: { merchantId: newMerchantId, gameId: newGameId },
    });

    expect(res.status).toBe(200);
    expect(res.data).toHaveProperty('id');
    expect(res.data).toHaveProperty('merchantId', newMerchantId);
    expect(res.data).toHaveProperty('gameId', newGameId);
    expect(res.data).toHaveProperty('balance', 0);
    expect(res.data).toHaveProperty('isActive', true);

    // Cleanup auto-created record
    await prisma.jackpotPool.deleteMany({
      where: { merchant_id: newMerchantId },
    });
  });
});
