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

describe('[GET /shutdowns/status] GetShutdownStatus', () => {
  beforeAll(async () => {
    await deactivateAllShutdowns();
    await liftAllActiveShutdownsViaApi();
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
        await API.get('/shutdowns/status');
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  describe('Without query params', () => {
    it('should return isShutdown false when no active shutdowns', async () => {
      const res = await API.get('/shutdowns/status', {
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      expect(res.data.isShutdown).toBe(false);
    });

    it('should return active shutdowns list when shutdowns exist', async () => {
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E status test',
      });

      const res = await API.get('/shutdowns/status', {
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      expect(res.data.isShutdown).toBe(true);
      expect(res.data.shutdowns).toBeDefined();
      expect(res.data.shutdowns.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('With gameId and merchantId params', () => {
    it('should return isShutdown false when no matching shutdown', async () => {
      const res = await API.get('/shutdowns/status', {
        params: { gameId: randomUUID(), merchantId: randomUUID() },
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      expect(res.data.isShutdown).toBe(false);
    });

    it('should detect SYSTEM shutdown via gameId+merchantId query', async () => {
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E status system test',
      });

      // Wait for Kafka consumer to process SHUTDOWN_INITIALIZED event
      await new Promise((r) => setTimeout(r, 1000));

      const res = await API.get('/shutdowns/status', {
        params: { gameId: randomUUID(), merchantId: randomUUID() },
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      expect(res.data.isShutdown).toBe(true);
      expect(res.data.level).toBe('SYSTEM');
    });
  });
});
