import { randomUUID } from 'crypto';

import { PrismaClient } from '@wtfstudios/db-client-aggregator';

import { API } from '../support/helpers/axios';
import { liftAllActiveShutdownsViaApi } from '../support/helpers/shutdown-cleanup';

const prisma = new PrismaClient();

const ADMIN_API_KEY = process.env.ADMIN_API_KEY ?? 'admin-api-key';

function adminHeaders() {
  return { 'x-admin-api-key': ADMIN_API_KEY };
}

const createdShutdownIds: string[] = [];

async function triggerShutdown(body: Record<string, unknown>): Promise<string> {
  const res = await API.post('/shutdowns', body, { headers: adminHeaders() });
  createdShutdownIds.push(res.data.id);
  return res.data.id;
}

async function cleanup() {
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

describe('[PUT /shutdowns] LiftShutdown', () => {
  beforeAll(async () => {
    await deactivateAllShutdowns();
  });

  afterEach(async () => {
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  describe('Authentication', () => {
    it('should return 401 without admin API key', async () => {
      try {
        await API.put('/shutdowns', { level: 'SYSTEM' });
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  describe('Successful lifts', () => {
    it('should lift an active SYSTEM shutdown', async () => {
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E lift test system',
      });

      const res = await API.put(
        '/shutdowns',
        { level: 'SYSTEM' },
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(res.data.shutdownId).toBeDefined();
      expect(res.data.isActive).toBe(false);
    });

    it('should lift an active GAME shutdown', async () => {
      const gameId = randomUUID();
      await triggerShutdown({
        level: 'GAME',
        game_id: gameId,
        reason: 'E2E lift test game',
      });

      const res = await API.put(
        '/shutdowns',
        { level: 'GAME', gameId },
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(res.data.shutdownId).toBeDefined();
    });

    it('should lift an active MERCHANT shutdown', async () => {
      const merchantId = randomUUID();
      await triggerShutdown({
        level: 'MERCHANT',
        merchant_id: merchantId,
        reason: 'E2E lift test merchant',
      });

      const res = await API.put(
        '/shutdowns',
        { level: 'MERCHANT', merchantId },
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(res.data.shutdownId).toBeDefined();
    });

    it('should lift an active GAME_MERCHANT shutdown', async () => {
      const gameId = randomUUID();
      const merchantId = randomUUID();
      await triggerShutdown({
        level: 'GAME_MERCHANT',
        game_id: gameId,
        merchant_id: merchantId,
        reason: 'E2E lift test game-merchant',
      });

      const res = await API.put(
        '/shutdowns',
        { level: 'GAME_MERCHANT', gameId, merchantId },
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(res.data.shutdownId).toBeDefined();
    });

    it('should update DB record to is_active=false after lift', async () => {
      const id = await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E lift persistence check',
      });

      await API.put(
        '/shutdowns',
        { level: 'SYSTEM' },
        { headers: adminHeaders() },
      );

      const record = await prisma.shutdowns.findUnique({ where: { id } });
      expect(record).not.toBeNull();
      expect(record!.is_active).toBe(false);
    });
  });

  describe('Not found', () => {
    it('should return 404 when no active shutdown at that level', async () => {
      try {
        await API.put(
          '/shutdowns',
          { level: 'SYSTEM' },
          { headers: adminHeaders() },
        );
        fail('Expected 404');
      } catch (error: any) {
        expect(error.response.status).toBe(404);
      }
    });

    it('should return 404 for non-matching game_id', async () => {
      const gameId = randomUUID();
      await triggerShutdown({
        level: 'GAME',
        game_id: gameId,
        reason: 'E2E lift not found test',
      });

      try {
        await API.put(
          '/shutdowns',
          { level: 'GAME', gameId: randomUUID() },
          { headers: adminHeaders() },
        );
        fail('Expected 404');
      } catch (error: any) {
        expect(error.response.status).toBe(404);
      }
    });
  });
});
