import { randomUUID } from 'node:crypto';

import { API } from '../support/helpers/axios';
import { prisma } from '../support/helpers/prisma';
import { liftAllActiveShutdownsViaApi } from '../support/helpers/shutdown-cleanup';

const ADMIN_API_KEY = process.env.ADMIN_API_KEY ?? 'admin-api-key';

function adminHeaders() {
  return { 'x-admin-api-key': ADMIN_API_KEY };
}

const createdShutdownIds: string[] = [];

describe('[GET /shutdowns/:shutdownId/report] ShutdownReport', () => {
  beforeAll(async () => {
    await liftAllActiveShutdownsViaApi();
  });

  afterAll(async () => {
    await liftAllActiveShutdownsViaApi();
    if (createdShutdownIds.length > 0) {
      await prisma.shutdowns.deleteMany({
        where: { id: { in: createdShutdownIds } },
      });
    }
    await prisma.$disconnect();
  });

  // --- Authentication ---

  describe('Authentication', () => {
    it('should return 401 without admin API key', async () => {
      try {
        await API.get(`/shutdowns/${randomUUID()}/report`);
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  // --- Happy paths ---

  describe('Report retrieval', () => {
    it('should return report for a shutdown with no affected transactions', async () => {
      // Create and immediately lift a shutdown
      const res = await API.post(
        '/shutdowns',
        { level: 'SYSTEM', reason: 'E2E report test clean' },
        { headers: adminHeaders() },
      );
      createdShutdownIds.push(res.data.id);

      await API.put(
        '/shutdowns',
        { level: 'SYSTEM' },
        { headers: adminHeaders() },
      );
      await new Promise((r) => setTimeout(r, 500));

      const report = await API.get(`/shutdowns/${res.data.id}/report`, {
        headers: adminHeaders(),
      });

      expect(report.status).toBe(200);
      expect(report.data).toHaveProperty('shutdown');
      expect(report.data).toHaveProperty('summary');
      expect(report.data).toHaveProperty('affectedTransactions');
      expect(report.data.summary).toHaveProperty('blockedTransactions');
      expect(report.data.summary).toHaveProperty('refundedTransactions');
      expect(report.data.summary).toHaveProperty('affectedPlayers');
      expect(report.data.summary).toHaveProperty('affectedMerchants');
    });

    it('should return report for still-active shutdown', async () => {
      const res = await API.post(
        '/shutdowns',
        { level: 'SYSTEM', reason: 'E2E report test active' },
        { headers: adminHeaders() },
      );
      createdShutdownIds.push(res.data.id);

      const report = await API.get(`/shutdowns/${res.data.id}/report`, {
        headers: adminHeaders(),
      });

      expect(report.status).toBe(200);
      expect(report.data.shutdown).toBeDefined();
    });
  });

  // --- Error cases ---

  describe('Error cases', () => {
    it('should return 404 for non-existent shutdownId', async () => {
      try {
        await API.get(`/shutdowns/${randomUUID()}/report`, {
          headers: adminHeaders(),
        });
        fail('Expected 404');
      } catch (error: any) {
        expect(error.response.status).toBe(404);
      }
    });

    it('should return 400 for invalid UUID format', async () => {
      try {
        await API.get('/shutdowns/not-a-uuid/report', {
          headers: adminHeaders(),
        });
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });
  });
});
