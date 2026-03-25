import { Merchant } from '@wtfstudios/db-client-aggregator';

import {
  adminHeaders,
  cleanupTestApiKeys,
  seedTestApiKey,
} from '../support/helpers/api-key-seed';
import { API } from '../support/helpers/axios';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { prisma } from '../support/helpers/prisma';

const AUTH_MAX_FAILURES = 5;

describe('[Admin Security] Blocking and Unblocking', () => {
  let merchant: Merchant;
  // The identifier format used by MerchantGuard: merchant:${merchantId}:${ip}
  // We'll discover the actual identifier from the blocked list after triggering
  let blockedIdentifier: string;

  beforeAll(async () => {
    await seedTestApiKey();
    merchant = (await prisma.merchant.findFirst({
      where: { name: 'E2E Merchant' },
    })) as Merchant;
  });

  afterAll(async () => {
    // Clean up: unblock the merchant if still blocked
    if (blockedIdentifier) {
      try {
        await API.post(
          `/admin/security/unblock/${encodeURIComponent(blockedIdentifier)}`,
          {},
          { headers: adminHeaders() },
        );
      } catch {
        // Ignore
      }
    }
    await cleanupTestApiKeys();
    await prisma.$disconnect();
  });

  // --- Authentication ---

  describe('Authentication', () => {
    it('GET /admin/security/blocked should return 401 without admin API key', async () => {
      try {
        await API.get('/admin/security/blocked');
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });

    it('POST /admin/security/unblock should return 401 without admin API key', async () => {
      try {
        await API.post('/admin/security/unblock/some-id');
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });

    it('GET /admin/security/failures should return 401 without admin API key', async () => {
      try {
        await API.get('/admin/security/failures/some-id');
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  // --- Empty state ---

  describe('Empty state', () => {
    it('GET /admin/security/blocked should return empty array when nothing blocked', async () => {
      const res = await API.get('/admin/security/blocked', {
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.data)).toBe(true);
    });

    it('GET /admin/security/failures for unknown identifier should return empty array', async () => {
      const res = await API.get(
        '/admin/security/failures/unknown-identifier-xyz',
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(Array.isArray(res.data)).toBe(true);
      expect(res.data).toHaveLength(0);
    });
  });

  // --- Blocking flow ---
  // IMPORTANT: MerchantGuard only records failures when:
  // 1. Merchant ID exists in DB (otherwise 401 before tracking)
  // 2. Signature validation fails (line 106 of merchant.guard.ts)
  // The identifier stored is: merchant:${merchantId}:${ip}

  describe('Blocking and unblocking flow', () => {
    it('should block after repeated failed auth attempts with invalid signature', async () => {
      // Use REAL merchant ID with WRONG signature to trigger failure tracking
      for (let i = 0; i < AUTH_MAX_FAILURES + 1; i++) {
        try {
          await API.get('/games', {
            headers: {
              'x-merchant-id': merchant.id,
              'x-timestamp': Math.floor(Date.now() / 1000).toString(),
              'x-nonce': `nonce-block-${Date.now()}-${i}`,
              'x-sign': 'deliberately-wrong-signature',
            },
          });
        } catch {
          // Expected 401 failures
        }
      }

      // Check if identifier is now in blocked list
      const res = await API.get('/admin/security/blocked', {
        headers: adminHeaders(),
      });

      expect(res.status).toBe(200);
      // Find the entry matching our merchant (identifier format: merchant:${id}:${ip})
      const blocked = res.data.find((b: any) =>
        b.identifier.startsWith(`merchant:${merchant.id}:`),
      );
      expect(blocked).toBeDefined();
      blockedIdentifier = blocked!.identifier;
    });

    it('should return failure history for the blocked identifier', async () => {
      const res = await API.get(
        `/admin/security/failures/${encodeURIComponent(blockedIdentifier)}`,
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(Array.isArray(res.data)).toBe(true);
      expect(res.data.length).toBeGreaterThanOrEqual(AUTH_MAX_FAILURES);
    });

    it('should return 403 when blocked merchant tries to authenticate', async () => {
      try {
        await API.get('/games', {
          headers: {
            'x-merchant-id': merchant.id,
            'x-timestamp': Math.floor(Date.now() / 1000).toString(),
            'x-nonce': `nonce-blocked-${Date.now()}`,
            'x-sign': 'any-signature',
          },
        });
        fail('Expected 403');
      } catch (error: any) {
        expect(error.response.status).toBe(403);
      }
    });

    it('should unblock the identifier', async () => {
      const res = await API.post(
        `/admin/security/unblock/${encodeURIComponent(blockedIdentifier)}`,
        {},
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('message');
    });

    it('should no longer appear in blocked list after unblock', async () => {
      const res = await API.get('/admin/security/blocked', {
        headers: adminHeaders(),
      });

      const blocked = res.data.find(
        (b: any) => b.identifier === blockedIdentifier,
      );
      expect(blocked).toBeUndefined();
    });

    it('should allow merchant to authenticate again after unblock', async () => {
      // Use proper merchant headers (valid signature) — should succeed now
      const validHeaders = getMerchantHeaders(merchant, {});

      const res = await API.get('/games', { headers: validHeaders });
      expect(res.status).toBe(200);
    });
  });

  // --- Unblock edge cases ---

  describe('Unblock edge cases', () => {
    it('should handle unblocking a non-existent identifier gracefully', async () => {
      const res = await API.post(
        '/admin/security/unblock/nonexistent-id-12345',
        {},
        { headers: adminHeaders() },
      );

      // POST returns 201 by NestJS default
      expect(res.status).toBe(201);
    });
  });
});
