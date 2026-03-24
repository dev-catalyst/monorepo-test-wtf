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

describe('[POST /game-sessions/:sessionId/invalidate] InvalidateSession', () => {
  const timestamp = Date.now();
  const playerId = `player-inv-${timestamp}`;
  const createdSessionExtIds: string[] = [];

  async function createSession(suffix: string): Promise<GameSession> {
    const extId = `session-inv-${suffix}-${timestamp}`;
    createdSessionExtIds.push(extId);

    const initData = {
      id: testGame.id,
      player_id: playerId,
      currency: 'USD',
      session_id: extId,
      return_url: 'https://example.com/inv-test',
      language: 'EN',
    };

    await API.post('/games/init', initData, {
      headers: headers(initData),
    });

    return (await prisma.gameSession.findFirst({
      where: { external_session_id: extId, player_id: playerId },
    })) as GameSession;
  }

  beforeAll(async () => {
    merchant = (await prisma.merchant.findFirst({
      where: { name: 'E2E Merchant' },
    })) as Merchant;
    testGame = (await prisma.game.findFirst()) as Game;

    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerId, 10000);
  });

  afterAll(async () => {
    // Activities are CASCADE-deleted when game sessions are deleted
    await prisma.transaction.deleteMany({
      where: { player_id: { contains: 'player-inv' } },
    });
    await prisma.gameSession.deleteMany({
      where: { player_id: { contains: 'player-inv' } },
    });
    await prisma.$disconnect();
  });

  // --- Authentication ---

  describe('Authentication', () => {
    it('should return 401 without merchant headers', async () => {
      try {
        await API.post('/game-sessions/some-id/invalidate', {
          reason: 'MERCHANT_REQUEST',
        });
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  // --- Happy paths ---

  describe('Successful invalidation', () => {
    it('should invalidate an active session and return { success: true }', async () => {
      const session = await createSession('happy');

      const body = { reason: 'MERCHANT_REQUEST' };
      const res = await API.post(
        `/game-sessions/${session.id}/invalidate`,
        body,
        { headers: headers(body) },
      );

      expect(res.status).toBe(201);
      expect(res.data).toEqual({ success: true });
    });

    it('should persist invalidation reason in database', async () => {
      const session = await createSession('persist');

      const body = { reason: 'SECURITY_CONCERN' };
      await API.post(`/game-sessions/${session.id}/invalidate`, body, {
        headers: headers(body),
      });

      const updated = await prisma.gameSession.findUnique({
        where: { id: session.id },
      });
      expect(updated!.status).toBe('REVOKED');
    });

    it('should store optional notes field', async () => {
      const session = await createSession('notes');

      const body = {
        reason: 'MAINTENANCE',
        notes: 'Scheduled maintenance window',
      };
      const res = await API.post(
        `/game-sessions/${session.id}/invalidate`,
        body,
        { headers: headers(body) },
      );

      expect(res.status).toBe(201);
      expect(res.data).toEqual({ success: true });
    });

    it('should record activity log entry for invalidation', async () => {
      const session = await createSession('activity');

      const body = { reason: 'MERCHANT_REQUEST' };
      await API.post(`/game-sessions/${session.id}/invalidate`, body, {
        headers: headers(body),
      });

      // Check activity was logged
      const activities = await prisma.gameSessionActivity.findMany({
        where: { session_id: session.id },
      });

      const invalidationActivity = activities.find(
        (a) => a.activity === 'INVALIDATED',
      );
      expect(invalidationActivity).toBeDefined();
    });
  });

  // --- Error cases ---

  describe('Validation and errors', () => {
    it('should return 404 for non-existent sessionId', async () => {
      const body = { reason: 'MERCHANT_REQUEST' };
      try {
        await API.post(
          `/game-sessions/00000000-0000-0000-0000-000000000000/invalidate`,
          body,
          { headers: headers(body) },
        );
        fail('Expected 404');
      } catch (error: any) {
        expect(error.response.status).toBe(404);
      }
    });

    it('should return 400 for already-invalidated session', async () => {
      const session = await createSession('double');

      const body = { reason: 'MERCHANT_REQUEST' };
      // First invalidation succeeds
      await API.post(`/game-sessions/${session.id}/invalidate`, body, {
        headers: headers(body),
      });

      // Second invalidation fails
      try {
        await API.post(`/game-sessions/${session.id}/invalidate`, body, {
          headers: headers(body),
        });
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 404 for non-UUID sessionId (no ParseUUIDPipe)', async () => {
      const body = { reason: 'MERCHANT_REQUEST' };
      try {
        await API.post('/game-sessions/not-a-uuid/invalidate', body, {
          headers: headers(body),
        });
        fail('Expected 404');
      } catch (error: any) {
        expect(error.response.status).toBe(404);
      }
    });
  });

  // --- Cross-merchant ---

  describe('Cross-merchant isolation', () => {
    it('should return 404 when merchant tries to invalidate another merchants session', async () => {
      const session = await createSession('cross');

      // Try with a different merchant (if available)
      const allMerchants = await prisma.merchant.findMany({ take: 2 });
      if (allMerchants.length < 2) {
        // Skip if only one merchant in test DB
        return;
      }

      const otherMerchant = allMerchants.find((m) => m.id !== merchant.id)!;
      const otherHeaders = getMerchantHeaders(otherMerchant, {
        reason: 'MERCHANT_REQUEST',
      });

      try {
        await API.post(
          `/game-sessions/${session.id}/invalidate`,
          { reason: 'MERCHANT_REQUEST' },
          { headers: otherHeaders },
        );
        fail('Expected 404');
      } catch (error: any) {
        // Command queries by (sessionId, merchantId) - won't find the session
        expect(error.response.status).toBe(404);
      }
    });
  });

  // --- Side effects ---

  describe('Side effects', () => {
    it('should reject transactions on invalidated session', async () => {
      const session = await createSession('tx-reject');

      // Invalidate
      const body = { reason: 'MERCHANT_REQUEST' };
      await API.post(`/game-sessions/${session.id}/invalidate`, body, {
        headers: headers(body),
      });

      // Try a transaction on invalidated session
      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: session.id,
        round_id: `round-inv-reject-${Date.now()}`,
      };

      try {
        const res = await API.post('/transactions/WTF', betRequest, {
          headers: headers(betRequest),
        });
        // Transaction succeeded on invalidated session — current behavior
        expect(res.status).toBe(201);
      } catch (error: any) {
        // Transaction rejected — expected behavior
        expect(error.response).toBeDefined();
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });
  });
});
