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

describe('[GET /shutdowns] GetActiveShutdowns', () => {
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
        await API.get('/shutdowns');
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  describe('Results', () => {
    it('should return empty array when no active shutdowns', async () => {
      const res = await API.get('/shutdowns', { headers: adminHeaders() });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.data)).toBe(true);
      expect(res.data).toHaveLength(0);
    });

    it('should return active shutdowns after trigger', async () => {
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E active list test',
      });

      const gameId = randomUUID();
      await triggerShutdown({
        level: 'GAME',
        game_id: gameId,
        reason: 'E2E active list game test',
      });

      const res = await API.get('/shutdowns', { headers: adminHeaders() });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.data)).toBe(true);
      expect(res.data.length).toBeGreaterThanOrEqual(2);
    });

    it('should not include lifted shutdowns', async () => {
      const id = await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E active list lifted test',
      });

      // Lift the shutdown
      await API.put(
        '/shutdowns',
        { level: 'SYSTEM' },
        { headers: adminHeaders() },
      );

      const res = await API.get('/shutdowns', { headers: adminHeaders() });

      expect(res.status).toBe(200);
      const found = res.data.find((s: any) => s.shutdownId === id);
      expect(found).toBeUndefined();
    });
  });
});
