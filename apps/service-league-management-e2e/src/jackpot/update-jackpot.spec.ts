import { PrismaClient } from '@wtfstudios/db-client-league-management';

import { API } from '../support/helpers/axios';

const prisma = new PrismaClient();

const TEST_MERCHANT_ID = `test-merchant-ujp-${Date.now()}`;
const TEST_GAME_ID = `test-game-ujp-${Date.now()}`;
let testJackpotId: string;

describe('[PATCH /jackpots/:jackpotId]', () => {
  beforeAll(async () => {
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

  it('should update jackpot pool and return id', async () => {
    const res = await API.patch(`/jackpots/${testJackpotId}`, {
      merchantId: TEST_MERCHANT_ID,
      gameId: TEST_GAME_ID,
    });

    expect(res.status).toBe(200);
    expect(res.data).toHaveProperty('id');
  });

  it('should return 200 with id even when body is empty', async () => {
    const res = await API.patch(`/jackpots/${testJackpotId}`, {});

    expect(res.status).toBe(200);
    expect(res.data).toHaveProperty('id');
  });
});
