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

let merchant: Merchant;
let testGame: Game;

function merchantHeaders(params?: Record<string, any>): Record<string, string> {
  return getMerchantHeaders(merchant, { ...params });
}

describe('[POST /game-sessions/players/:playerId/invalidate] CloseAllPlayerSessions', () => {
  const timestamp = Date.now();
  const playerId = `player-close-${timestamp}`;

  async function createSession(suffix: string): Promise<GameSession> {
    const extId = `session-close-${suffix}-${timestamp}`;

    const initData = {
      id: testGame.id,
      player_id: playerId,
      currency: 'USD',
      session_id: extId,
      return_url: 'https://example.com/close-test',
      language: 'EN',
    };

    await API.post('/games/init', initData, {
      headers: merchantHeaders(initData),
    });

    return (await prisma.gameSession.findFirst({
      where: { external_session_id: extId, player_id: playerId },
    })) as GameSession;
  }

  beforeAll(async () => {
    await seedTestApiKey();
    merchant = (await prisma.merchant.findFirst({
      where: { name: 'E2E Merchant' },
    })) as Merchant;
    testGame = (await prisma.game.findFirst()) as Game;

    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerId, 10000);
  });

  afterAll(async () => {
    await prisma.transaction.deleteMany({
      where: { player_id: { contains: 'player-close' } },
    });
    await prisma.gameSession.deleteMany({
      where: { player_id: { contains: 'player-close' } },
    });
    await cleanupTestApiKeys();
    await prisma.$disconnect();
  });

  // --- Authentication ---

  describe('Authentication', () => {
    it('should return 401 without admin API key', async () => {
      try {
        await API.post(
          `/game-sessions/players/${playerId}/invalidate?merchant_id=${merchant.id}`,
        );
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });

    it('should return 401 with invalid admin API key', async () => {
      try {
        await API.post(
          `/game-sessions/players/${playerId}/invalidate?merchant_id=${merchant.id}`,
          {},
          { headers: { 'x-api-key': 'wrong-key' } },
        );
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  // --- Happy paths ---

  describe('Successful close', () => {
    it('should close all active sessions for a player', async () => {
      await createSession('close1');

      const res = await API.post(
        `/game-sessions/players/${playerId}/invalidate?merchant_id=${merchant.id}`,
        {},
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('closed_count');
      expect(res.data.closed_count).toBeGreaterThanOrEqual(1);
    });

    it('should return closed_count 0 for player with no active sessions', async () => {
      const nonExistentPlayer = `player-noexist-${Date.now()}`;

      const res = await API.post(
        `/game-sessions/players/${nonExistentPlayer}/invalidate?merchant_id=${merchant.id}`,
        {},
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      expect(res.data.closed_count).toBe(0);
    });
  });

  // --- Validation ---

  describe('Validation', () => {
    it('should return 400 when merchant_id query param is missing', async () => {
      try {
        await API.post(
          `/game-sessions/players/${playerId}/invalidate`,
          {},
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return closed_count 0 for invalid playerId format', async () => {
      const res = await API.post(
        `/game-sessions/players/not-a-real-player/invalidate?merchant_id=${merchant.id}`,
        {},
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      expect(res.data.closed_count).toBe(0);
    });
  });
});
