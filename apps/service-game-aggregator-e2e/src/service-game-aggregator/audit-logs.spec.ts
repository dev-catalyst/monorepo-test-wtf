import { API } from '../support/helpers/axios';
import { prisma } from '../support/helpers/prisma';

const ADMIN_API_KEY = process.env.ADMIN_API_KEY ?? 'admin-api-key';

function adminHeaders() {
  return { 'x-admin-api-key': ADMIN_API_KEY };
}

describe('[GET /admin/audit] AuditLogs', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  // --- Authentication ---

  describe('Authentication', () => {
    it('should return 401 without admin API key', async () => {
      try {
        await API.get('/admin/audit');
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  // --- Retrieval ---

  describe('Retrieval', () => {
    it('should return paginated audit log entries', async () => {
      const res = await API.get('/admin/audit', {
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('items');
      expect(res.data).toHaveProperty('total');
      expect(res.data).toHaveProperty('page');
      expect(res.data).toHaveProperty('pageSize');
      expect(Array.isArray(res.data.items)).toBe(true);
    });

    it('should support page and pageSize parameters', async () => {
      const res = await API.get('/admin/audit', {
        params: { page: 1, pageSize: 2 },
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      expect(res.data.page).toBe(1);
      expect(res.data.pageSize).toBe(2);
      expect(res.data.items.length).toBeLessThanOrEqual(2);
    });
  });

  // --- Filtering ---

  describe('Filtering', () => {
    it('should filter by action', async () => {
      const res = await API.get('/admin/audit', {
        params: { action: 'GAME_SESSION_CREATED' },
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      if (res.data.items.length > 0) {
        res.data.items.forEach((item: any) => {
          expect(item.action).toBe('GAME_SESSION_CREATED');
        });
      }
    });

    it('should filter by actorType', async () => {
      const res = await API.get('/admin/audit', {
        params: { actorType: 'MERCHANT' },
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      if (res.data.items.length > 0) {
        res.data.items.forEach((item: any) => {
          expect(item.actorType).toBe('MERCHANT');
        });
      }
    });

    it('should filter by resourceType', async () => {
      const res = await API.get('/admin/audit', {
        params: { resourceType: 'GAME_SESSION' },
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      if (res.data.items.length > 0) {
        res.data.items.forEach((item: any) => {
          expect(item.resourceType).toBe('GAME_SESSION');
        });
      }
    });

    it('should filter by date range', async () => {
      const now = new Date();
      const pastDate = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 1 day ago

      const res = await API.get('/admin/audit', {
        params: {
          startDate: pastDate.toISOString(),
          endDate: now.toISOString(),
        },
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.data.items)).toBe(true);
    });

    it('should return empty result for non-matching filters', async () => {
      const res = await API.get('/admin/audit', {
        params: { action: 'NONEXISTENT_ACTION_XYZ' },
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      expect(res.data.items).toHaveLength(0);
      expect(res.data.total).toBe(0);
    });

    it('should support combined filters', async () => {
      const res = await API.get('/admin/audit', {
        params: {
          actorType: 'MERCHANT',
          resourceType: 'GAME_SESSION',
        },
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      if (res.data.items.length > 0) {
        res.data.items.forEach((item: any) => {
          expect(item.actorType).toBe('MERCHANT');
          expect(item.resourceType).toBe('GAME_SESSION');
        });
      }
    });
  });
});
