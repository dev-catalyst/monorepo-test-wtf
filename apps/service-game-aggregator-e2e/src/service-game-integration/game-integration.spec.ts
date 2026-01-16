import { IntegrationErrorCode } from '@wtfstudios/common';
import {
  Game,
  GameSession,
  Merchant,
  PrismaClient,
} from '@wtfstudios/db-client-aggregator';

import { API } from '../support/helpers/axios';
import { fakeMerchantHelper } from '../support/helpers/fake-merchant-helper';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';

const prisma = new PrismaClient();
let merchant: Merchant;
let testGame: Game;

function headers(params?: Record<string, any>): Record<string, string> {
  return getMerchantHeaders(merchant, { ...params });
}

describe('[Game Integration]', () => {
  let sessionId: string;
  let playerId: string;
  let gameSession: GameSession;

  beforeAll(async () => {
    // Setup test data
    merchant = (await prisma.merchant.findFirst({
      where: {
        name: 'E2E Merchant',
      },
    })) as Merchant;
    testGame = (await prisma.game.findFirst()) as Game;

    if (!merchant) {
      throw new Error('No merchant found in database for testing');
    }
    if (!testGame) {
      throw new Error('No game found in database for testing');
    }

    // Generate unique test identifiers
    const timestamp = Date.now();
    sessionId = `session-e2e-${timestamp}`;
    playerId = `player-e2e-${timestamp}`;
  });

  describe('Game Session Initialization', () => {
    it('should initialize a game session successfully', async () => {
      const initData = {
        id: testGame.id,
        player_id: playerId,
        currency: 'USD',
        session_id: sessionId,
        return_url: 'https://example.com/demo-return',
        language: 'EN',
      };

      const res = await API.post('/games/init', initData, {
        headers: headers(initData),
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('url');
      expect(typeof res.data.url).toBe('string');
      expect(res.data.url).toMatch(/^https?:\/\/.+/);

      // Verify session was created in database
      gameSession = (await prisma.gameSession.findFirst({
        where: {
          external_session_id: sessionId,
          player_id: playerId,
          is_demo: false,
        },
      })) as GameSession;

      expect(gameSession).toBeTruthy();
      expect(gameSession.is_demo).toBe(false);
      expect(gameSession.currency).toBe('USD');
      expect(gameSession.status).toBe('INITIATED');
    });

    it('should activate the game session', async () => {
      // Simulate session activation (this would normally happen when the game loads)
      await prisma.gameSession.update({
        where: { id: gameSession.id },
        data: { status: 'ACTIVE' },
      });

      // Verify session is now active
      const updatedSession = await prisma.gameSession.findUnique({
        where: { id: gameSession.id },
      });
      expect(updatedSession?.status).toBe('ACTIVE');
    });
  });

  describe('Game Transactions', () => {
    beforeEach(async () => {
      // Reset fake merchant API for each test
      await fakeMerchantHelper.reset();
      // Set initial balance for test player
      await fakeMerchantHelper.setPlayerBalance(playerId, 1000);
    });

    it('should handle balance request and return player balance from merchant API', async () => {
      const balanceRequest = {
        action: 'balance',
        session_id: gameSession.id,
        round_id: 'round-1',
      };

      // Make actual HTTP call to /transactions/WTF endpoint
      const res = await API.post('/transactions/WTF', balanceRequest, {
        headers: headers(balanceRequest),
      });

      expect(res.data).toHaveProperty('status', 'success');
      expect(res.data).toHaveProperty('balance', 1000);
      expect(res.data.transaction_id).toBeDefined();
    });

    it('should handle bet transaction and update balance via merchant API', async () => {
      const betAmount = 100;
      const betRequest = {
        action: 'bet',
        amount: betAmount,
        session_id: gameSession.id,
        round_id: 'round-1',
      };

      // Make actual HTTP call to /transactions/WTF endpoint
      const res = await API.post('/transactions/WTF', betRequest, {
        headers: headers(betRequest),
      });

      expect(res.data).toHaveProperty('status', 'success');
      expect(res.data).toHaveProperty('balance', 900); // 1000 - 100
      expect(res.data.transaction_id).toBeDefined();

      // Verify the balance was updated in the fake merchant API
      const playerState = await fakeMerchantHelper.getPlayerState(playerId);
      expect(playerState.balance).toBe(900);
    });

    it('should handle win transaction and update balance via merchant API', async () => {
      const winAmount = 250;
      const winRequest = {
        action: 'win',
        amount: winAmount,
        session_id: gameSession.id,
        round_id: 'round-1',
      };

      // Make actual HTTP call to /transactions/WTF endpoint
      const res = await API.post('/transactions/WTF', winRequest, {
        headers: headers(winRequest),
      });

      expect(res.data).toHaveProperty('status', 'success');
      expect(res.data).toHaveProperty('balance', 1250); // 1000 + 250
      expect(res.data.transaction_id).toBeDefined();

      // Verify the balance was updated in the fake merchant API
      const playerState = await fakeMerchantHelper.getPlayerState(playerId);
      expect(playerState.balance).toBe(1250);
    });

    it('should handle refund transaction and restore balance via merchant API', async () => {
      // First place a bet to have something to refund
      const betRequest = {
        action: 'bet',
        amount: 200,
        session_id: gameSession.id,
        round_id: 'round-1',
      };

      const betRes = await API.post('/transactions/WTF', betRequest, {
        headers: headers(betRequest),
      });

      expect(betRes.data.balance).toBe(800); // 1000 - 200

      // Now refund the bet
      const refundRequest = {
        action: 'refund',
        amount: 200,
        session_id: gameSession.id,
        round_id: 'round-1',
      };

      const refundRes = await API.post('/transactions/WTF', refundRequest, {
        headers: headers(refundRequest),
      });

      expect(refundRes.data).toHaveProperty('status', 'success');
      expect(refundRes.data).toHaveProperty('balance', 1000); // 800 + 200 (back to original)
      expect(refundRes.data.transaction_id).toBeDefined();
    });

    it('should handle insufficient funds error from merchant API', async () => {
      // Set a low balance
      await fakeMerchantHelper.setPlayerBalance(playerId, 50);

      const largeBetRequest = {
        action: 'bet',
        amount: 100, // More than available balance
        session_id: gameSession.id,
        round_id: 'round-insufficient',
      };

      // This should fail because of insufficient funds
      try {
        await API.post('/transactions/WTF', largeBetRequest, {
          headers: headers(largeBetRequest),
        });
        fail('Expected request to fail for insufficient funds');
      } catch (error: any) {
        // The API should return an error response
        expect(error.response).toBeDefined();
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }

      // Verify balance remains unchanged
      const playerState = await fakeMerchantHelper.getPlayerState(playerId);
      expect(playerState.balance).toBe(50);
    });

    it('should handle merchant API internal errors', async () => {
      // Simulate internal error
      await fakeMerchantHelper.simulateError(
        IntegrationErrorCode.INTERNAL_ERROR,
      );

      const balanceRequest = {
        action: 'balance',
        session_id: gameSession.id,
        round_id: 'round-error',
      };

      // This should fail because of internal error
      try {
        await API.post('/transactions/WTF', balanceRequest, {
          headers: headers(balanceRequest),
        });
        fail('Expected request to fail for internal error');
      } catch (error: any) {
        // The API should return an error response
        expect(error.response).toBeDefined();
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should track transaction history for a player', async () => {
      // Perform multiple transactions via HTTP calls
      const betRequest = {
        action: 'bet',
        amount: 100,
        session_id: gameSession.id,
        round_id: 'round-1',
      };

      const betRes = await API.post('/transactions/WTF', betRequest, {
        headers: headers(betRequest),
      });

      expect(betRes.data.balance).toBe(900); // 1000 - 100

      const winRequest = {
        action: 'win',
        amount: 150,
        session_id: gameSession.id,
        round_id: 'round-1',
      };

      const winRes = await API.post('/transactions/WTF', winRequest, {
        headers: headers(winRequest),
      });

      expect(winRes.data.balance).toBe(1050); // 900 + 150

      // Verify the transaction history in the fake merchant API
      const playerState = await fakeMerchantHelper.getPlayerState(playerId);
      expect(playerState.transactionCount).toBe(2);
      expect(playerState.balance).toBe(1050);
      expect(playerState.transactions[0].action).toBe('BET');
      expect(playerState.transactions[1].action).toBe('WIN');
    });
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { player_id: playerId },
          { player_id: { contains: 'player-e2e' } },
          { player_id: { contains: 'player-2' } },
          { player_id: { contains: 'real-player' } },
        ],
      },
    });

    await prisma.gameSession.deleteMany({
      where: {
        OR: [
          { player_id: playerId },
          { player_id: { contains: 'player-e2e' } },
          { player_id: { contains: 'player-2' } },
          { player_id: { contains: 'real-player' } },
        ],
      },
    });

    await prisma.$disconnect();
  });
});
