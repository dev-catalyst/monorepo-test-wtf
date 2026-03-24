import { Game, GameSession, Merchant } from '@wtfstudios/db-client-aggregator';

import { API } from '../support/helpers/axios';
import { fakeMerchantHelper } from '../support/helpers/fake-merchant-helper';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { prisma } from '../support/helpers/prisma';

let merchant: Merchant;
let testGame: Game;

function headers(params?: Record<string, any>): Record<string, string> {
  return getMerchantHeaders(merchant, { ...params });
}

describe('[GET /games/sessions/:sessionId/activities] SessionActivities', () => {
  const timestamp = Date.now();
  const playerId = `player-act-${timestamp}`;
  let gameSession: GameSession;
  const sessionExtId = `session-act-${timestamp}`;

  beforeAll(async () => {
    merchant = (await prisma.merchant.findFirst({
      where: { name: 'E2E Merchant' },
    })) as Merchant;
    testGame = (await prisma.game.findFirst()) as Game;

    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerId, 10000);

    // Create a session (this should generate a CREATED activity)
    const initData = {
      id: testGame.id,
      player_id: playerId,
      currency: 'USD',
      session_id: sessionExtId,
      return_url: 'https://example.com/act-test',
      language: 'EN',
    };

    await API.post('/games/init', initData, {
      headers: headers(initData),
    });

    gameSession = (await prisma.gameSession.findFirst({
      where: { external_session_id: sessionExtId, player_id: playerId },
    })) as GameSession;
  });

  afterAll(async () => {
    await prisma.gameSessionActivity.deleteMany({
      where: { session_id: gameSession.id },
    });
    await prisma.transaction.deleteMany({
      where: { player_id: { contains: 'player-act' } },
    });
    await prisma.gameSession.deleteMany({
      where: { player_id: { contains: 'player-act' } },
    });
    await prisma.$disconnect();
  });

  // --- Authentication ---

  describe('Authentication', () => {
    it('should return 401 without merchant headers', async () => {
      try {
        await API.get(`/games/sessions/${gameSession.id}/activities`);
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  // --- Happy paths ---

  describe('Activity retrieval', () => {
    it('should return activities after session creation', async () => {
      const res = await API.get(
        `/games/sessions/${gameSession.id}/activities`,
        { headers: headers() },
      );

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('items');
      expect(res.data).toHaveProperty('total');
      expect(res.data).toHaveProperty('page');
      expect(res.data).toHaveProperty('pageSize');
      expect(Array.isArray(res.data.items)).toBe(true);
      expect(res.data.items.length).toBeGreaterThanOrEqual(1);
    });

    it('should support pagination parameters', async () => {
      const params = { page: 1, pageSize: 1 };
      const res = await API.get(
        `/games/sessions/${gameSession.id}/activities`,
        { params, headers: headers(params) },
      );

      expect(res.status).toBe(200);
      expect(res.data.page).toBe(1);
      expect(res.data.pageSize).toBe(1);
      expect(res.data.items.length).toBeLessThanOrEqual(1);
    });
  });

  // --- Error cases ---

  describe('Error cases', () => {
    it('should return empty results for non-existent sessionId', async () => {
      const res = await API.get(
        '/games/sessions/00000000-0000-0000-0000-000000000000/activities',
        { headers: headers() },
      );

      expect(res.status).toBe(200);
      expect(res.data.items).toHaveLength(0);
      expect(res.data.total).toBe(0);
    });
  });
});
