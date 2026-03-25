import { IntegrationErrorCode } from '@wtfstudios/common';
import { Game, Merchant } from '@wtfstudios/db-client-aggregator';

import {
  adminHeaders,
  cleanupTestApiKeys,
  seedTestApiKey,
} from '../support/helpers/api-key-seed';
import { API } from '../support/helpers/axios';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { prisma } from '../support/helpers/prisma';

describe('[/merchant-games/*]', () => {
  let merchant: Merchant;
  let testGame: Game;

  beforeAll(async () => {
    await seedTestApiKey();
    merchant = (await prisma.merchant.findFirst({
      where: { name: 'E2E Merchant' },
    })) as Merchant;
    testGame = (await prisma.game.findFirst()) as Game;

    if (!merchant) {
      throw new Error('No merchant found in database for testing');
    }
    if (!testGame) {
      throw new Error('No game found in database for testing');
    }
  });

  describe('Admin CRUD', () => {
    it('should return 401 without admin API key', async () => {
      try {
        await API.get(`/merchant-games/${merchant.id}/${testGame.id}`);
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });

    it('should return null when no config exists', async () => {
      // Clean up any existing config first
      await prisma.merchantGame.deleteMany({
        where: {
          merchant_id: merchant.id,
          game_id: testGame.id,
        },
      });

      const res = await API.get(
        `/merchant-games/${merchant.id}/${testGame.id}`,
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(res.data).toBeFalsy();
    });

    it('should create merchant game config', async () => {
      const body = {
        minBet: 5,
        maxBet: 500,
        isEnabled: true,
      };

      const res = await API.post(
        `/merchant-games/${merchant.id}/${testGame.id}`,
        body,
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      expect(res.data.merchantId).toBe(merchant.id);
      expect(res.data.gameId).toBe(testGame.id);
      expect(res.data.minBet).toBe(5);
      expect(res.data.maxBet).toBe(500);
      expect(res.data.isEnabled).toBe(true);
    });

    it('should read back the config', async () => {
      const res = await API.get(
        `/merchant-games/${merchant.id}/${testGame.id}`,
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(res.data.merchantId).toBe(merchant.id);
      expect(res.data.gameId).toBe(testGame.id);
      expect(res.data.minBet).toBe(5);
      expect(res.data.maxBet).toBe(500);
    });

    it('should update existing config via upsert', async () => {
      const body = {
        minBet: 10,
        maxBet: 200,
        isEnabled: true,
      };

      const res = await API.post(
        `/merchant-games/${merchant.id}/${testGame.id}`,
        body,
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      expect(res.data.minBet).toBe(10);
      expect(res.data.maxBet).toBe(200);
    });
  });

  describe('Bet Limits Enforcement', () => {
    let sessionId: string;
    let playerId: string;
    let gameSessionId: string;

    function merchantHeaders(params?: Record<string, any>) {
      return getMerchantHeaders(merchant, { ...params });
    }

    beforeAll(async () => {
      // Set strict limits for this merchant+game
      await prisma.merchantGame.upsert({
        where: {
          merchant_id_game_id: {
            merchant_id: merchant.id,
            game_id: testGame.id,
          },
        },
        create: {
          merchant_id: merchant.id,
          game_id: testGame.id,
          min_bet: 10,
          max_bet: 100,
          is_enabled: true,
        },
        update: {
          min_bet: 10,
          max_bet: 100,
          is_enabled: true,
        },
      });

      // Create a game session for bet tests
      const timestamp = Date.now();
      sessionId = `bet-limit-session-${timestamp}`;
      playerId = `bet-limit-player-${timestamp}`;

      const initData = {
        id: testGame.id,
        player_id: playerId,
        currency: 'USD',
        session_id: sessionId,
        return_url: 'https://example.com/return',
        language: 'EN',
        is_demo: false,
      };

      await API.post('/games/init', initData, {
        headers: merchantHeaders(initData),
      });

      const gameSession = await prisma.gameSession.findFirst({
        where: {
          external_session_id: sessionId,
          player_id: playerId,
        },
      });

      if (!gameSession) {
        throw new Error('Failed to create game session for bet limit tests');
      }

      gameSessionId = gameSession.id;
    });

    it('should reject bet below minimum limit', async () => {
      const betRequest = {
        action: 'bet',
        amount: 1, // Below min_bet of 10
        session_id: gameSessionId,
        round_id: 'round-limit-min',
      };

      try {
        await API.post('/transactions/WTF', betRequest, {
          headers: merchantHeaders(betRequest),
        });
        fail('Expected request to fail with 500');
      } catch (error: any) {
        expect(error.response.status).toBe(500);
        expect(error.response.data.error.code).toBe('WTF-5001');
        expect(error.response.data.error.message).toContain(
          IntegrationErrorCode.BET_TOO_SMALL,
        );
      }
    });

    it('should reject bet above maximum limit', async () => {
      const betRequest = {
        action: 'bet',
        amount: 500, // Above max_bet of 100
        session_id: gameSessionId,
        round_id: 'round-limit-max',
      };

      try {
        await API.post('/transactions/WTF', betRequest, {
          headers: merchantHeaders(betRequest),
        });
        fail('Expected request to fail with 500');
      } catch (error: any) {
        expect(error.response.status).toBe(500);
        expect(error.response.data.error.code).toBe('WTF-5001');
        expect(error.response.data.error.message).toContain(
          IntegrationErrorCode.BET_TOO_LARGE,
        );
      }
    });

    afterAll(async () => {
      // Clean up test data
      await prisma.transaction.deleteMany({
        where: { player_id: playerId },
      });
      await prisma.gameSession.deleteMany({
        where: { player_id: playerId },
      });
    });
  });

  describe('Games list includes bet limits', () => {
    function merchantHeaders(params?: Record<string, any>) {
      return getMerchantHeaders(merchant, { ...params });
    }

    it('should return minBet, maxBet, and betLimits in game response', async () => {
      const res = await API.get('/games', {
        headers: merchantHeaders(),
      });

      expect(res.status).toBe(200);
      if (res.data.items.length > 0) {
        const game = res.data.items[0];
        expect(game).toHaveProperty('minBet');
        expect(game).toHaveProperty('maxBet');
        expect(typeof game.minBet).toBe('number');
        expect(typeof game.maxBet).toBe('number');
      }
    });
  });

  afterAll(async () => {
    // Clean up merchant game config
    await prisma.merchantGame.deleteMany({
      where: {
        merchant_id: merchant.id,
        game_id: testGame.id,
      },
    });

    await cleanupTestApiKeys();
    await prisma.$disconnect();
  });
});
