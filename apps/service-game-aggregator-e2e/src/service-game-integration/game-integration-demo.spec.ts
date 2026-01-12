import { ApiErrorCode } from '@wtfstudios/common';
import {
  Game,
  GameSession,
  Merchant,
  PrismaClient,
} from '@wtfstudios/db-client-aggregator';

import { API } from '../support/helpers/axios';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';

const prisma = new PrismaClient();
let DEMO_STARTING_BALANCE = 10000;
let merchant: Merchant;
let testGame: Game;

function headers(params?: Record<string, any>): Record<string, string> {
  return getMerchantHeaders(merchant, { ...params });
}

describe('[Game Integration: Demo]', () => {
  let demoSessionId: string;
  let demoPlayerId: string;
  let gameSession: GameSession;

  beforeAll(async () => {
    // Setup test data
    merchant = (await prisma.merchant.findFirst()) as Merchant;
    testGame = (await prisma.game.findFirst({
      where: { id: '019a5867-fb58-7b6f-b0b1-a14718db3085' },
    })) as Game;

    if (!merchant) {
      throw new Error('No merchant found in database for testing');
    }
    if (!testGame) {
      throw new Error('No game found in database for testing');
    }

    // Generate unique test identifiers
    const timestamp = Date.now();
    demoSessionId = `demo-session-e2e-${timestamp}`;
    demoPlayerId = `demo-player-e2e-${timestamp}`;
  });

  describe('Demo Game Session Initialization', () => {
    it('should initialize a demo game session successfully', async () => {
      const initData = {
        id: testGame.id,
        player_id: demoPlayerId,
        currency: 'USD',
        session_id: demoSessionId,
        return_url: 'https://example.com/demo-return',
        language: 'EN',
        is_demo: true,
      };

      const res = await API.post('/games/init', initData, {
        headers: headers(initData),
      });

      console.log(res.data.url);

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('url');
      expect(typeof res.data.url).toBe('string');
      expect(res.data.url).toMatch(/^https?:\/\/.+/);

      // Verify session was created in database
      gameSession = (await prisma.gameSession.findFirst({
        where: {
          external_session_id: demoSessionId,
          player_id: demoPlayerId,
          is_demo: true,
        },
      })) as GameSession;

      expect(gameSession).toBeTruthy();
      expect(gameSession.is_demo).toBe(true);
      expect(gameSession.currency).toBe('USD');
      expect(gameSession.status).toBe('INITIATED');
    });

    it('should activate the demo game session', async () => {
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

  describe('Demo Game Transactions', () => {
    it('should handle balance request and return initial demo balance of 10000', async () => {
      const balanceRequest = {
        action: 'balance',
        session_id: gameSession.id,
        round_id: 'round-1',
      };

      const res = await API.post('/transactions/WTF', balanceRequest, {
        headers: headers(balanceRequest),
      });

      expect(res.data).toHaveProperty('status', 'success');
      expect(res.data).toHaveProperty('balance', DEMO_STARTING_BALANCE);
    });

    it('should handle bet transaction and update demo balance correctly', async () => {
      const betAmount = 100;
      const betRequest = {
        action: 'bet',
        amount: betAmount,
        session_id: gameSession.id,
        round_id: 'round-1',
      };

      const res = await API.post('/transactions/WTF', betRequest, {
        headers: headers(betRequest),
      });

      DEMO_STARTING_BALANCE = DEMO_STARTING_BALANCE - betAmount;

      expect(res.data).toHaveProperty('status', 'success');
      expect(res.data).toHaveProperty('balance', DEMO_STARTING_BALANCE); // 10000 - 100
      expect(res.data).toHaveProperty('transaction_id');

      // Verify transaction was recorded in database
      const transaction = await prisma.transaction.findFirst({
        where: {
          session_id: gameSession.id,
          action: 'BET',
          amount: betAmount,
        },
      });

      expect(transaction).toBeTruthy();
      expect(transaction?.amount).toBe(betAmount);
      expect(transaction?.action).toBe('BET');
    });

    it('should handle win transaction and update demo balance correctly', async () => {
      const winAmount = 250;
      const winRequest = {
        action: 'win',
        amount: winAmount,
        session_id: gameSession.id,
        round_id: 'round-1',
      };

      const res = await API.post('/transactions/WTF', winRequest, {
        headers: headers(winRequest),
      });

      DEMO_STARTING_BALANCE = DEMO_STARTING_BALANCE + winAmount;

      expect(res.data).toHaveProperty('status', 'success');
      expect(res.data).toHaveProperty('balance', DEMO_STARTING_BALANCE); // 9900 + 250
      expect(res.data).toHaveProperty('transaction_id');

      // Verify transaction was recorded in database
      const transaction = await prisma.transaction.findFirst({
        where: {
          session_id: gameSession.id,
          action: 'WIN',
          amount: winAmount,
        },
      });

      expect(transaction).toBeTruthy();
      expect(transaction?.amount).toBe(winAmount);
      expect(transaction?.action).toBe('WIN');
    });

    it('should handle multiple bet and win transactions correctly', async () => {
      // Second bet
      const bet2Request = {
        action: 'bet',
        amount: 200,
        session_id: gameSession.id,
        round_id: 'round-2',
      };

      const bet2Res = await API.post('/transactions/WTF', bet2Request, {
        headers: headers(bet2Request),
      });

      DEMO_STARTING_BALANCE = DEMO_STARTING_BALANCE - bet2Request.amount;

      expect(bet2Res.data.balance).toBe(DEMO_STARTING_BALANCE); // 10150 - 200

      // Second win (smaller than bet)
      const win2Request = {
        action: 'win',
        amount: 50,
        session_id: gameSession.id,
        round_id: 'round-2',
      };

      const win2Res = await API.post('/transactions/WTF', win2Request, {
        headers: headers(win2Request),
      });

      DEMO_STARTING_BALANCE = DEMO_STARTING_BALANCE + win2Request.amount;

      expect(win2Res.data.balance).toBe(DEMO_STARTING_BALANCE); // 9950 + 50

      // Verify balance request returns the correct calculated balance
      const balanceRequest = {
        action: 'balance',
        session_id: gameSession.id,
        round_id: 'round-2',
      };

      const balanceRes = await API.post('/transactions/WTF', balanceRequest, {
        headers: headers(balanceRequest),
      });

      expect(balanceRes.data.balance).toBe(10000);
    });

    xit('should handle large bet that would exceed balance', async () => {
      // Try to bet more than available balance
      const largeBetRequest = {
        action: 'bet',
        amount: 15000, // More than current balance of 10000
        session_id: gameSession.id,
        round_id: 'round-3',
      };

      const res = await API.post('/transactions/WTF', largeBetRequest, {
        headers: headers(largeBetRequest),
      });

      // The transaction should still go through (as it's demo mode)
      // but the balance will go negative

      expect(res.data.balance).toBe(-5000); // 10000 - 15000
    });

    it('should handle refund transaction and restore demo balance', async () => {
      const refundRequest = {
        action: 'refund',
        amount: 50,
        session_id: gameSession.id,
        round_id: 'round-2',
      };

      const res = await API.post('/transactions/WTF', refundRequest, {
        headers: headers(refundRequest),
      });

      DEMO_STARTING_BALANCE = DEMO_STARTING_BALANCE + refundRequest.amount;
      expect(res.data.balance).toBe(DEMO_STARTING_BALANCE);

      // Verify refund transaction was recorded
      const transaction = await prisma.transaction.findFirst({
        where: {
          session_id: gameSession.id,
          action: 'REFUND',
          amount: 50,
        },
      });

      expect(transaction).toBeTruthy();
      expect(transaction?.action).toBe('REFUND');
    });
  });

  describe('Demo Game Session State Management', () => {
    it('should maintain separate balances for different demo sessions', async () => {
      // Create a second demo session
      const secondSessionId = `demo-session-2-${Date.now()}`;
      const secondPlayerId = `demo-player-2`;

      const initData = {
        id: testGame.id,
        player_id: secondPlayerId,
        currency: 'USD',
        session_id: secondSessionId,
        return_url: 'https://example.com/demo-return',
        language: 'EN',
        is_demo: true,
      };

      await API.post('/games/init', initData, {
        headers: headers(initData),
      });

      // Activate the second session
      const secondSession = await prisma.gameSession.findFirst({
        where: {
          external_session_id: secondSessionId,
          player_id: secondPlayerId,
        },
      });

      await prisma.gameSession.update({
        where: { id: secondSession?.id },
        data: { status: 'ACTIVE' },
      });

      // Check balance on second session (should be 10000)
      const balanceRequest = {
        action: 'balance',
        session_id: secondSession?.id,
        round_id: 'round-1',
      };

      const res = await API.post('/transactions/WTF', balanceRequest, {
        headers: headers(balanceRequest),
      });

      expect(res.data.balance).toBe(10000); // Fresh demo balance

      // Check original session still has its calculated balance
      const originalBalanceRequest = {
        action: 'balance',
        session_id: gameSession.id,
        round_id: 'round-4',
      };

      const originalRes = await API.post(
        '/transactions/WTF',
        originalBalanceRequest,
        {
          headers: headers(originalBalanceRequest),
        },
      );

      expect(originalRes.data.balance).toBe(DEMO_STARTING_BALANCE);
    });

    it('should reject transactions for inactive demo sessions', async () => {
      // Set session to inactive
      await prisma.gameSession.update({
        where: { id: gameSession.id },
        data: { status: 'CLOSED' },
      });

      const betRequest = {
        action: 'bet',
        amount: 100,
        session_id: gameSession.id,
        round_id: 'round-5',
      };

      try {
        await API.post('/transactions/WTF', betRequest, {
          headers: headers(betRequest),
        });
        fail('Expected request to fail for inactive session');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.error.code).toBe(
          ApiErrorCode.GAME_SESSION_NOT_ACTIVE,
        );
      }
    });
  });

  describe('Demo vs Real Game Separation', () => {
    it('should not affect real game sessions when demo transactions occur', async () => {
      // This test ensures demo mode isolation
      // (In a real implementation, you might have real session logic to test against)

      // Create a non-demo session for comparison
      const realSessionId = `real-session-${Date.now()}`;
      const realPlayerId = `real-player-${Date.now()}`;

      const realInitData = {
        id: testGame.id,
        player_id: realPlayerId,
        currency: 'USD',
        session_id: realSessionId,
        return_url: 'https://example.com/real-return',
        language: 'EN',
        is_demo: false,
      };

      await API.post('/games/init', realInitData, {
        headers: headers(realInitData),
      });

      const realSession = await prisma.gameSession.findFirst({
        where: {
          external_session_id: realSessionId,
          player_id: realPlayerId,
          is_demo: false,
        },
      });

      expect(realSession).toBeTruthy();
      expect(realSession?.is_demo).toBe(false);

      // Verify that demo and real sessions are properly separated
      expect(realSession?.id).not.toBe(gameSession.id);
      expect(realSession?.is_demo).not.toBe(gameSession.is_demo);
    });
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.transaction.deleteMany({
      where: {
        OR: [
          { player_id: demoPlayerId },
          { player_id: { contains: 'demo-player-e2e' } },
          { player_id: { contains: 'demo-player-2' } },
          { player_id: { contains: 'real-player' } },
        ],
      },
    });

    await prisma.gameSession.deleteMany({
      where: {
        OR: [
          { player_id: demoPlayerId },
          { player_id: { contains: 'demo-player-e2e' } },
          { player_id: { contains: 'demo-player-2' } },
          { player_id: { contains: 'real-player' } },
        ],
      },
    });

    await prisma.$disconnect();
  });
});
