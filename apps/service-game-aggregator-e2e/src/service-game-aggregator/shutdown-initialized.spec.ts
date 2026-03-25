import { randomUUID } from 'node:crypto';

import {
  adminHeaders,
  cleanupTestApiKeys,
  seedTestApiKey,
} from '../support/helpers/api-key-seed';
import { API } from '../support/helpers/axios';
import { prisma } from '../support/helpers/prisma';
import { liftAllActiveShutdownsViaApi } from '../support/helpers/shutdown-cleanup';

const createdShutdownIds: string[] = [];

async function cleanupCreated() {
  await liftAllActiveShutdownsViaApi();

  if (createdShutdownIds.length > 0) {
    await prisma.shutdowns.deleteMany({
      where: { id: { in: createdShutdownIds } },
    });
    createdShutdownIds.length = 0;
  }
}

async function deactivateAllShutdowns() {
  await prisma.shutdowns.updateMany({
    where: { is_active: true },
    data: { is_active: false },
  });
}

describe('[POST /shutdowns] TriggerShutdown', () => {
  beforeAll(async () => {
    await seedTestApiKey();
    await deactivateAllShutdowns();
  });

  afterEach(async () => {
    await cleanupCreated();
  });

  afterAll(async () => {
    await cleanupCreated();
    await cleanupTestApiKeys();
    await prisma.$disconnect();
  });

  // --- Authentication ---

  describe('Authentication', () => {
    it('should return 401 without admin API key', async () => {
      try {
        await API.post('/shutdowns', {
          level: 'SYSTEM',
          reason: 'Test shutdown without auth',
        });
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });

    it('should return 401 with invalid admin API key', async () => {
      try {
        await API.post(
          '/shutdowns',
          {
            level: 'SYSTEM',
            reason: 'Test shutdown with bad auth',
          },
          { headers: { 'x-api-key': 'wrong-key' } },
        );
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  // --- Happy paths ---

  describe('Successful triggers', () => {
    it('should trigger SYSTEM level shutdown', async () => {
      const res = await API.post(
        '/shutdowns',
        {
          level: 'SYSTEM',
          reason: 'E2E test system shutdown',
        },
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('id');
      expect(res.data.level).toBe('SYSTEM');
      expect(res.data.reason).toBe('E2E test system shutdown');
      createdShutdownIds.push(res.data.id);
    });

    it('should trigger GAME level shutdown with game_id', async () => {
      const gameId = randomUUID();

      const res = await API.post(
        '/shutdowns',
        {
          level: 'GAME',
          game_id: gameId,
          reason: 'E2E test game shutdown',
        },
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('id');
      expect(res.data.level).toBe('GAME');
      createdShutdownIds.push(res.data.id);
    });

    it('should trigger MERCHANT level shutdown with merchant_id', async () => {
      const merchantId = randomUUID();

      const res = await API.post(
        '/shutdowns',
        {
          level: 'MERCHANT',
          merchant_id: merchantId,
          reason: 'E2E test merchant shutdown',
        },
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('id');
      expect(res.data.level).toBe('MERCHANT');
      createdShutdownIds.push(res.data.id);
    });

    it('should trigger GAME_MERCHANT level shutdown with both IDs', async () => {
      const gameId = randomUUID();
      const merchantId = randomUUID();

      const res = await API.post(
        '/shutdowns',
        {
          level: 'GAME_MERCHANT',
          game_id: gameId,
          merchant_id: merchantId,
          reason: 'E2E test game-merchant shutdown',
        },
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('id');
      expect(res.data.level).toBe('GAME_MERCHANT');
      createdShutdownIds.push(res.data.id);
    });

    it('should persist shutdown in database', async () => {
      const res = await API.post(
        '/shutdowns',
        {
          level: 'SYSTEM',
          reason: 'E2E test persistence check',
        },
        { headers: adminHeaders() },
      );

      createdShutdownIds.push(res.data.id);

      const record = await prisma.shutdowns.findUnique({
        where: { id: res.data.id },
      });

      expect(record).not.toBeNull();
      expect(record!.level).toBe('SYSTEM');
      expect(record!.is_active).toBe(true);
      expect(record!.reason).toBe('E2E test persistence check');
    });
  });

  // --- Validation errors ---

  describe('Validation', () => {
    it('should return 400 when level is missing', async () => {
      try {
        await API.post(
          '/shutdowns',
          { reason: 'No level provided' },
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when level is invalid', async () => {
      try {
        await API.post(
          '/shutdowns',
          { level: 'INVALID_LEVEL', reason: 'Bad level' },
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when reason is missing', async () => {
      try {
        await API.post(
          '/shutdowns',
          { level: 'SYSTEM' },
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for GAME level without game_id', async () => {
      try {
        await API.post(
          '/shutdowns',
          { level: 'GAME', reason: 'Missing game_id for GAME' },
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for MERCHANT level without merchant_id', async () => {
      try {
        await API.post(
          '/shutdowns',
          { level: 'MERCHANT', reason: 'Missing merchant_id for MERCHANT' },
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for GAME_MERCHANT level without game_id', async () => {
      try {
        await API.post(
          '/shutdowns',
          {
            level: 'GAME_MERCHANT',
            merchant_id: randomUUID(),
            reason: 'Missing game_id for GAME_MERCHANT',
          },
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for GAME_MERCHANT level without merchant_id', async () => {
      try {
        await API.post(
          '/shutdowns',
          {
            level: 'GAME_MERCHANT',
            game_id: randomUUID(),
            reason: 'Missing merchant_id for GAME_MERCHANT',
          },
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for GAME_MERCHANT level without both IDs', async () => {
      try {
        await API.post(
          '/shutdowns',
          {
            level: 'GAME_MERCHANT',
            reason: 'Missing both IDs for GAME_MERCHANT',
          },
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for invalid game_id (not UUID)', async () => {
      try {
        await API.post(
          '/shutdowns',
          {
            level: 'GAME',
            game_id: 'not-a-uuid',
            reason: 'Invalid game_id format',
          },
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for invalid merchant_id (not UUID)', async () => {
      try {
        await API.post(
          '/shutdowns',
          {
            level: 'MERCHANT',
            merchant_id: 'not-a-uuid',
            reason: 'Invalid merchant_id format',
          },
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });
  });

  // --- Conflict ---

  describe('Conflict', () => {
    it('should return 409 when triggering duplicate SYSTEM shutdown', async () => {
      const res = await API.post(
        '/shutdowns',
        {
          level: 'SYSTEM',
          reason: 'E2E first system shutdown',
        },
        { headers: adminHeaders() },
      );

      createdShutdownIds.push(res.data.id);

      try {
        await API.post(
          '/shutdowns',
          {
            level: 'SYSTEM',
            reason: 'E2E duplicate system shutdown',
          },
          { headers: adminHeaders() },
        );
        fail('Expected 409');
      } catch (error: any) {
        expect(error.response.status).toBe(409);
      }
    });

    it('should return 409 when triggering duplicate GAME shutdown for same game_id', async () => {
      const gameId = randomUUID();

      const res = await API.post(
        '/shutdowns',
        {
          level: 'GAME',
          game_id: gameId,
          reason: 'E2E first game shutdown',
        },
        { headers: adminHeaders() },
      );

      createdShutdownIds.push(res.data.id);

      try {
        await API.post(
          '/shutdowns',
          {
            level: 'GAME',
            game_id: gameId,
            reason: 'E2E duplicate game shutdown',
          },
          { headers: adminHeaders() },
        );
        fail('Expected 409');
      } catch (error: any) {
        expect(error.response.status).toBe(409);
      }
    });

    it('should allow same level shutdown for different game_ids', async () => {
      const gameId1 = randomUUID();
      const gameId2 = randomUUID();

      const res1 = await API.post(
        '/shutdowns',
        {
          level: 'GAME',
          game_id: gameId1,
          reason: 'E2E game shutdown 1',
        },
        { headers: adminHeaders() },
      );

      createdShutdownIds.push(res1.data.id);

      const res2 = await API.post(
        '/shutdowns',
        {
          level: 'GAME',
          game_id: gameId2,
          reason: 'E2E game shutdown 2',
        },
        { headers: adminHeaders() },
      );

      expect(res2.status).toBe(201);
      createdShutdownIds.push(res2.data.id);
    });
  });

  // --- refundPendingBets parameter ---

  describe('refundPendingBets parameter', () => {
    it('should accept refundPendingBets=true query parameter', async () => {
      const res = await API.post(
        '/shutdowns?refundPendingBets=true',
        {
          level: 'SYSTEM',
          reason: 'E2E refund pending bets test',
        },
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      createdShutdownIds.push(res.data.id);
    });

    it('should accept refundPendingBets=false query parameter', async () => {
      const res = await API.post(
        '/shutdowns?refundPendingBets=false',
        {
          level: 'SYSTEM',
          reason: 'E2E no refund test',
        },
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      createdShutdownIds.push(res.data.id);
    });
  });
});
