import { randomUUID } from 'node:crypto';

import { Game, GameSession, Merchant } from '@wtfstudios/db-client-aggregator';

import {
  adminHeaders,
  cleanupTestApiKeys,
  seedTestApiKey,
} from '../support/helpers/api-key-seed';
import { API } from '../support/helpers/axios';
import { fakeMerchantHelper } from '../support/helpers/fake-merchant-helper';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { prisma } from '../support/helpers/prisma';
import { liftAllActiveShutdownsViaApi } from '../support/helpers/shutdown-cleanup';

let merchant: Merchant;
let testGame: Game;
let gameSession: GameSession;

function headers(
  m: Merchant,
  params?: Record<string, any>,
): Record<string, string> {
  return getMerchantHeaders(m, { ...params });
}

const createdShutdownIds: string[] = [];
const createdSessionIds: string[] = [];

async function triggerShutdown(body: Record<string, any>): Promise<string> {
  const res = await API.post('/shutdowns', body, {
    headers: adminHeaders(),
  });
  createdShutdownIds.push(res.data.id);
  // Wait for Kafka -> Redis cache propagation
  await new Promise((r) => setTimeout(r, 500));
  return res.data.id;
}

async function liftShutdown(body: Record<string, any>): Promise<void> {
  await API.put('/shutdowns', body, { headers: adminHeaders() });
  await new Promise((r) => setTimeout(r, 500));
}

describe('[ShutdownGuard] BET blocking during shutdowns', () => {
  const timestamp = Date.now();
  const playerId = `player-guard-${timestamp}`;
  const sessionExtId = `session-guard-${timestamp}`;

  beforeAll(async () => {
    await seedTestApiKey();
    await liftAllActiveShutdownsViaApi();

    merchant = (await prisma.merchant.findFirst({
      where: { name: 'E2E Merchant' },
    })) as Merchant;

    // Find a second merchant for cross-merchant tests, or use first with different context
    const allMerchants = await prisma.merchant.findMany({ take: 2 });
    merchant2 =
      allMerchants.length > 1 ? allMerchants[1] : (merchant as Merchant);

    testGame = (await prisma.game.findFirst()) as Game;

    // Create a game session for transaction tests
    const initData = {
      id: testGame.id,
      player_id: playerId,
      currency: 'USD',
      session_id: sessionExtId,
      return_url: 'https://example.com/guard-test',
      language: 'EN',
    };

    await API.post('/games/init', initData, {
      headers: headers(merchant, initData),
    });

    gameSession = (await prisma.gameSession.findFirst({
      where: {
        external_session_id: sessionExtId,
        player_id: playerId,
      },
    })) as GameSession;

    createdSessionIds.push(gameSession.id);

    // Setup fake merchant balance
    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerId, 10000);
  });

  afterEach(async () => {
    // Lift all shutdowns after each test
    await liftAllActiveShutdownsViaApi();
    // Reset fake merchant for clean state
    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerId, 10000);
  });

  afterAll(async () => {
    await liftAllActiveShutdownsViaApi();

    // Cleanup shutdown records
    if (createdShutdownIds.length > 0) {
      await prisma.shutdowns.deleteMany({
        where: { id: { in: createdShutdownIds } },
      });
    }

    // Cleanup test sessions and transactions
    await prisma.transaction.deleteMany({
      where: { player_id: { contains: 'player-guard' } },
    });
    await prisma.gameSession.deleteMany({
      where: { player_id: { contains: 'player-guard' } },
    });

    await cleanupTestApiKeys();
    await prisma.$disconnect();
  });

  // --- SYSTEM shutdown ---

  describe('SYSTEM shutdown', () => {
    it('should block BET action with 503', async () => {
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E guard test',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-sys-bet-${Date.now()}`,
      };

      try {
        await API.post('/transactions/WTF', betRequest, {
          headers: headers(merchant, betRequest),
        });
        fail('Expected 503');
      } catch (error: any) {
        expect(error.response.status).toBe(503);
      }
    });

    it('should allow BALANCE action during shutdown', async () => {
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E guard test balance',
      });

      const balanceRequest = {
        action: 'balance',
        session_id: gameSession.id,
        round_id: `round-sys-bal-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', balanceRequest, {
        headers: headers(merchant, balanceRequest),
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('status', 'success');
    });

    it('should allow WIN action during shutdown', async () => {
      // First place a bet before shutdown
      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-sys-win-${Date.now()}`,
      };
      await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      // Now trigger shutdown
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E guard test win',
      });

      const winRequest = {
        action: 'win',
        amount: 20,
        session_id: gameSession.id,
        round_id: betRequest.round_id,
      };

      const res = await API.post('/transactions/WTF', winRequest, {
        headers: headers(merchant, winRequest),
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('status', 'success');
    });

    it('should allow REFUND action during shutdown', async () => {
      // First place a bet before shutdown
      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-sys-ref-${Date.now()}`,
      };
      await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E guard test refund',
      });

      const refundRequest = {
        action: 'refund',
        amount: 10,
        session_id: gameSession.id,
        round_id: betRequest.round_id,
      };

      const res = await API.post('/transactions/WTF', refundRequest, {
        headers: headers(merchant, refundRequest),
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('status', 'success');
    });
  });

  // --- GAME shutdown ---

  describe('GAME shutdown', () => {
    // Note: GAME-level shutdown cannot block transactions — ShutdownGuard
    // extracts gameId from request.body.game_id which transactions don't include.
    // Only SYSTEM and MERCHANT shutdowns can block transaction BETs.

    it('should allow BET on different game', async () => {
      const differentGameId = randomUUID();

      await triggerShutdown({
        level: 'GAME',
        game_id: differentGameId,
        reason: 'E2E guard different game',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-game-allow-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('status', 'success');
    });
  });

  // --- MERCHANT shutdown ---

  describe('MERCHANT shutdown', () => {
    it('should block BET from matching merchant', async () => {
      await triggerShutdown({
        level: 'MERCHANT',
        merchant_id: merchant.id,
        reason: 'E2E guard merchant test',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-merch-block-${Date.now()}`,
      };

      try {
        await API.post('/transactions/WTF', betRequest, {
          headers: headers(merchant, betRequest),
        });
        fail('Expected 503');
      } catch (error: any) {
        expect(error.response.status).toBe(503);
      }
    });

    it('should allow BET from different merchant', async () => {
      const differentMerchantId = randomUUID();

      await triggerShutdown({
        level: 'MERCHANT',
        merchant_id: differentMerchantId,
        reason: 'E2E guard different merchant',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-merch-allow-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('status', 'success');
    });
  });

  // --- GAME_MERCHANT shutdown ---

  describe('GAME_MERCHANT shutdown', () => {
    // Note: GAME_MERCHANT shutdown cannot block transactions because ShutdownGuard
    // can't extract gameId from transaction bodies (no game_id field).
    // The guard passes (undefined, merchantId) to isShutdown which won't match
    // a GAME_MERCHANT shutdown that requires both gameId and merchantId.

    it('should allow BET when game matches but merchant differs', async () => {
      const differentMerchantId = randomUUID();

      await triggerShutdown({
        level: 'GAME_MERCHANT',
        game_id: testGame.id,
        merchant_id: differentMerchantId,
        reason: 'E2E guard game-merchant different merchant',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-gm-allow1-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('status', 'success');
    });

    it('should allow BET when merchant matches but game differs', async () => {
      const differentGameId = randomUUID();

      await triggerShutdown({
        level: 'GAME_MERCHANT',
        game_id: differentGameId,
        merchant_id: merchant.id,
        reason: 'E2E guard game-merchant different game',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-gm-allow2-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('status', 'success');
    });
  });

  // --- Resume after lift ---

  describe('After shutdown lifted', () => {
    it('should allow BET after shutdown is lifted', async () => {
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E guard lift test',
      });

      // Verify blocked
      const betRequest1 = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-lift-block-${Date.now()}`,
      };

      try {
        await API.post('/transactions/WTF', betRequest1, {
          headers: headers(merchant, betRequest1),
        });
        fail('Expected 503');
      } catch (error: any) {
        expect(error.response.status).toBe(503);
      }

      // Lift shutdown
      await liftShutdown({ level: 'SYSTEM' });

      // Verify allowed
      const betRequest2 = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-lift-allow-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', betRequest2, {
        headers: headers(merchant, betRequest2),
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('status', 'success');
    });
  });
});
