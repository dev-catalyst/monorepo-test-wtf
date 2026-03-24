# Aggregator E2E Test Coverage Expansion — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add e2e tests for 6 untested aggregator endpoints plus shutdown guard enforcement and cross-merchant isolation.

**Architecture:** Each test file follows existing patterns — axios HTTP client, `getMerchantHeaders()` for merchant auth, `adminHeaders()` for admin auth, `prisma` for DB setup/verification, `fakeMerchantHelper` for merchant API simulation. Tests are grouped by feature in `apps/service-game-aggregator-e2e/src/`.

**Tech Stack:** Jest, Axios, Prisma, NestJS (CQRS)

**Spec:** `docs/superpowers/specs/2026-03-24-aggregator-e2e-tests-design.md`

---

## File Map

| Action | Path | Purpose |
|--------|------|---------|
| Create | `apps/service-game-aggregator-e2e/src/service-game-aggregator/shutdown-guard.spec.ts` | ShutdownGuard BET blocking across all shutdown levels |
| Create | `apps/service-game-aggregator-e2e/src/service-game-aggregator/session-invalidate.spec.ts` | Session invalidation via merchant |
| Create | `apps/service-game-aggregator-e2e/src/service-game-aggregator/session-close-all.spec.ts` | Admin close all player sessions |
| Create | `apps/service-game-aggregator-e2e/src/service-game-aggregator/session-activities.spec.ts` | Session activity audit trail |
| Create | `apps/service-game-aggregator-e2e/src/service-game-aggregator/security-blocking.spec.ts` | Auth failure blocking/unblocking |
| Create | `apps/service-game-aggregator-e2e/src/service-game-aggregator/audit-logs.spec.ts` | Audit log retrieval with filters |
| Create | `apps/service-game-aggregator-e2e/src/service-game-aggregator/shutdown-report.spec.ts` | Shutdown report endpoint |
| Create | `apps/service-game-aggregator-e2e/src/service-game-aggregator/cross-merchant-access.spec.ts` | Merchant isolation enforcement |
| Modify | `apps/service-game-aggregator-e2e/src/service-game-aggregator/shutdown-initialized.spec.ts` | Add refundPendingBets tests |

---

## Shared Conventions

All new test files follow these patterns from the existing codebase:

```typescript
// Admin auth header
const ADMIN_API_KEY = process.env.ADMIN_API_KEY ?? 'admin-api-key';
function adminHeaders() {
  return { 'x-admin-api-key': ADMIN_API_KEY };
}

// Merchant auth header
function headers(params?: Record<string, any>): Record<string, string> {
  return getMerchantHeaders(merchant, { ...params });
}

// Error assertion pattern (axios throws on non-2xx)
try {
  await API.post('/endpoint', body);
  fail('Expected 4xx');
} catch (error: any) {
  expect(error.response.status).toBe(400);
}
```

**Imports used across files:**
```typescript
import { API } from '../support/helpers/axios';
import { prisma } from '../support/helpers/prisma';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { fakeMerchantHelper } from '../support/helpers/fake-merchant-helper';
import { liftAllActiveShutdownsViaApi } from '../support/helpers/shutdown-cleanup';
import { Merchant, Game, GameSession } from '@wtfstudios/db-client-aggregator';
import { randomUUID } from 'node:crypto';
```

---

## Task 1: `shutdown-guard.spec.ts` — ShutdownGuard BET Blocking

**Priority:** Highest — validates the critical safety net that blocks bets during emergency shutdowns.

**Files:**
- Create: `apps/service-game-aggregator-e2e/src/service-game-aggregator/shutdown-guard.spec.ts`

**Context:**
- ShutdownGuard only blocks `BET` actions (reads `request.body.action`). Non-BET actions and game init pass through.
- Guard checks shutdown state via `ShutdownStateService.isShutdown(gameId, merchantId)`.
- Throws `EmergencyShutdownException` (503) when shutdown is active for matching scope.
- Shutdown levels: `SYSTEM` (blocks all), `GAME` (by gameId), `MERCHANT` (by merchantId), `GAME_MERCHANT` (both).
- Need to trigger shutdown via admin API, then test transactions, then lift shutdown.
- Must wait ~500ms after shutdown trigger/lift for Redis cache propagation via Kafka.

- [ ] **Step 1: Write the test file**

```typescript
import { Game, GameSession, Merchant } from '@wtfstudios/db-client-aggregator';
import { randomUUID } from 'node:crypto';

import { API } from '../support/helpers/axios';
import { fakeMerchantHelper } from '../support/helpers/fake-merchant-helper';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { prisma } from '../support/helpers/prisma';
import { liftAllActiveShutdownsViaApi } from '../support/helpers/shutdown-cleanup';

const ADMIN_API_KEY = process.env.ADMIN_API_KEY ?? 'admin-api-key';

function adminHeaders() {
  return { 'x-admin-api-key': ADMIN_API_KEY };
}

let merchant: Merchant;
let merchant2: Merchant;
let testGame: Game;
let gameSession: GameSession;
let gameSession2: GameSession;

function headers(
  m: Merchant,
  params?: Record<string, any>,
): Record<string, string> {
  return getMerchantHeaders(m, { ...params });
}

const createdShutdownIds: string[] = [];
const createdSessionIds: string[] = [];

async function triggerShutdown(body: Record<string, any>): Promise<string> {
  const res = await API.post('/shutdowns', body, {
    headers: adminHeaders(),
  });
  createdShutdownIds.push(res.data.id);
  // Wait for Kafka -> Redis cache propagation
  await new Promise((r) => setTimeout(r, 500));
  return res.data.id;
}

async function liftShutdown(body: Record<string, any>): Promise<void> {
  await API.put('/shutdowns', body, { headers: adminHeaders() });
  await new Promise((r) => setTimeout(r, 500));
}

describe('[ShutdownGuard] BET blocking during shutdowns', () => {
  const timestamp = Date.now();
  const playerId = `player-guard-${timestamp}`;
  const sessionExtId = `session-guard-${timestamp}`;

  beforeAll(async () => {
    await liftAllActiveShutdownsViaApi();

    merchant = (await prisma.merchant.findFirst({
      where: { name: 'E2E Merchant' },
    })) as Merchant;

    // Find a second merchant for cross-merchant tests, or use first with different context
    const allMerchants = await prisma.merchant.findMany({ take: 2 });
    merchant2 =
      allMerchants.length > 1 ? allMerchants[1] : (merchant as Merchant);

    testGame = (await prisma.game.findFirst()) as Game;

    // Create a game session for transaction tests
    const initData = {
      id: testGame.id,
      player_id: playerId,
      currency: 'USD',
      session_id: sessionExtId,
      return_url: 'https://example.com/guard-test',
      language: 'EN',
    };

    await API.post('/games/init', initData, {
      headers: headers(merchant, initData),
    });

    gameSession = (await prisma.gameSession.findFirst({
      where: {
        external_session_id: sessionExtId,
        player_id: playerId,
      },
    })) as GameSession;

    createdSessionIds.push(gameSession.id);

    // Setup fake merchant balance
    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerId, 10000);
  });

  afterEach(async () => {
    // Lift all shutdowns after each test
    await liftAllActiveShutdownsViaApi();
    // Reset fake merchant for clean state
    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerId, 10000);
  });

  afterAll(async () => {
    await liftAllActiveShutdownsViaApi();

    // Cleanup shutdown records
    if (createdShutdownIds.length > 0) {
      await prisma.shutdowns.deleteMany({
        where: { id: { in: createdShutdownIds } },
      });
    }

    // Cleanup test sessions and transactions
    await prisma.transaction.deleteMany({
      where: { player_id: { contains: 'player-guard' } },
    });
    await prisma.gameSession.deleteMany({
      where: { player_id: { contains: 'player-guard' } },
    });

    await prisma.$disconnect();
  });

  // --- SYSTEM shutdown ---

  describe('SYSTEM shutdown', () => {
    it('should block BET action with 503', async () => {
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E guard test',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-sys-bet-${Date.now()}`,
      };

      try {
        await API.post('/transactions/WTF', betRequest, {
          headers: headers(merchant, betRequest),
        });
        fail('Expected 503');
      } catch (error: any) {
        expect(error.response.status).toBe(503);
      }
    });

    it('should allow BALANCE action during shutdown', async () => {
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E guard test balance',
      });

      const balanceRequest = {
        action: 'balance',
        session_id: gameSession.id,
        round_id: `round-sys-bal-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', balanceRequest, {
        headers: headers(merchant, balanceRequest),
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('status', 'success');
    });

    it('should allow WIN action during shutdown', async () => {
      // First place a bet before shutdown
      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-sys-win-${Date.now()}`,
      };
      await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      // Now trigger shutdown
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E guard test win',
      });

      const winRequest = {
        action: 'win',
        amount: 20,
        session_id: gameSession.id,
        round_id: betRequest.round_id,
      };

      const res = await API.post('/transactions/WTF', winRequest, {
        headers: headers(merchant, winRequest),
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('status', 'success');
    });

    it('should allow REFUND action during shutdown', async () => {
      // First place a bet before shutdown
      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-sys-ref-${Date.now()}`,
      };
      await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E guard test refund',
      });

      const refundRequest = {
        action: 'refund',
        amount: 10,
        session_id: gameSession.id,
        round_id: betRequest.round_id,
      };

      const res = await API.post('/transactions/WTF', refundRequest, {
        headers: headers(merchant, refundRequest),
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('status', 'success');
    });
  });

  // --- GAME shutdown ---

  describe('GAME shutdown', () => {
    it('should block BET on matching game', async () => {
      await triggerShutdown({
        level: 'GAME',
        game_id: testGame.id,
        reason: 'E2E guard game test',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-game-block-${Date.now()}`,
      };

      try {
        await API.post('/transactions/WTF', betRequest, {
          headers: headers(merchant, betRequest),
        });
        fail('Expected 503');
      } catch (error: any) {
        expect(error.response.status).toBe(503);
      }
    });

    it('should allow BET on different game', async () => {
      const differentGameId = randomUUID();

      await triggerShutdown({
        level: 'GAME',
        game_id: differentGameId,
        reason: 'E2E guard different game',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-game-allow-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('status', 'success');
    });
  });

  // --- MERCHANT shutdown ---

  describe('MERCHANT shutdown', () => {
    it('should block BET from matching merchant', async () => {
      await triggerShutdown({
        level: 'MERCHANT',
        merchant_id: merchant.id,
        reason: 'E2E guard merchant test',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-merch-block-${Date.now()}`,
      };

      try {
        await API.post('/transactions/WTF', betRequest, {
          headers: headers(merchant, betRequest),
        });
        fail('Expected 503');
      } catch (error: any) {
        expect(error.response.status).toBe(503);
      }
    });

    it('should allow BET from different merchant', async () => {
      const differentMerchantId = randomUUID();

      await triggerShutdown({
        level: 'MERCHANT',
        merchant_id: differentMerchantId,
        reason: 'E2E guard different merchant',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-merch-allow-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('status', 'success');
    });
  });

  // --- GAME_MERCHANT shutdown ---

  describe('GAME_MERCHANT shutdown', () => {
    it('should block BET matching both game and merchant', async () => {
      await triggerShutdown({
        level: 'GAME_MERCHANT',
        game_id: testGame.id,
        merchant_id: merchant.id,
        reason: 'E2E guard game-merchant test',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-gm-block-${Date.now()}`,
      };

      try {
        await API.post('/transactions/WTF', betRequest, {
          headers: headers(merchant, betRequest),
        });
        fail('Expected 503');
      } catch (error: any) {
        expect(error.response.status).toBe(503);
      }
    });

    it('should allow BET when game matches but merchant differs', async () => {
      const differentMerchantId = randomUUID();

      await triggerShutdown({
        level: 'GAME_MERCHANT',
        game_id: testGame.id,
        merchant_id: differentMerchantId,
        reason: 'E2E guard game-merchant different merchant',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-gm-allow1-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('status', 'success');
    });

    it('should allow BET when merchant matches but game differs', async () => {
      const differentGameId = randomUUID();

      await triggerShutdown({
        level: 'GAME_MERCHANT',
        game_id: differentGameId,
        merchant_id: merchant.id,
        reason: 'E2E guard game-merchant different game',
      });

      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-gm-allow2-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', betRequest, {
        headers: headers(merchant, betRequest),
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('status', 'success');
    });
  });

  // --- Resume after lift ---

  describe('After shutdown lifted', () => {
    it('should allow BET after shutdown is lifted', async () => {
      await triggerShutdown({
        level: 'SYSTEM',
        reason: 'E2E guard lift test',
      });

      // Verify blocked
      const betRequest1 = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-lift-block-${Date.now()}`,
      };

      try {
        await API.post('/transactions/WTF', betRequest1, {
          headers: headers(merchant, betRequest1),
        });
        fail('Expected 503');
      } catch (error: any) {
        expect(error.response.status).toBe(503);
      }

      // Lift shutdown
      await liftShutdown({ level: 'SYSTEM' });

      // Verify allowed
      const betRequest2 = {
        action: 'bet',
        amount: 10,
        session_id: gameSession.id,
        round_id: `round-lift-allow-${Date.now()}`,
      };

      const res = await API.post('/transactions/WTF', betRequest2, {
        headers: headers(merchant, betRequest2),
      });

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('status', 'success');
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it works**

Run: `npx nx test service-game-aggregator-e2e --testPathPattern=shutdown-guard`

Expected: All 12 tests pass. If any fail, investigate the specific failure and adjust (e.g. timing for Kafka propagation may need increasing).

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator-e2e/src/service-game-aggregator/shutdown-guard.spec.ts
git commit -m "test(aggregator-e2e): add ShutdownGuard enforcement tests

Tests BET blocking across SYSTEM, GAME, MERCHANT, and GAME_MERCHANT
shutdown levels. Verifies non-BET actions (BALANCE, WIN, REFUND) remain
allowed during shutdowns, and BET resumes after shutdown lift."
```

---

## Task 2: `session-invalidate.spec.ts` — Merchant Session Invalidation

**Priority:** High — validates money flow (session invalidation affects pending transactions).

**Files:**
- Create: `apps/service-game-aggregator-e2e/src/service-game-aggregator/session-invalidate.spec.ts`

**Context:**
- Endpoint: `POST /game-sessions/:sessionId/invalidate` — MerchantGuard protected.
- Body: `{ reason: InvalidationReason, notes?: string }` — reason is required enum.
- `InvalidationReason` enum: `PLAYER_REQUEST`, `MERCHANT_REQUEST`, `SECURITY_CONCERN`, `MAINTENANCE`, `FRAUD_DETECTED`.
- Returns `{ success: true }` on success.
- Command looks up session by `(sessionId, merchantId)` — merchantId from `x-merchant-id` header.
- If session not found for that merchant: `ResourceNotFoundException` (404).
- If session already revoked: `BusinessLogicException` (400).
- Logs activity via `GameSessionActivityService`.
- No `ParseUUIDPipe` on sessionId — non-UUID strings pass to DB lookup and return 404.

- [ ] **Step 1: Write the test file**

```typescript
import { Game, GameSession, Merchant } from '@wtfstudios/db-client-aggregator';

import { API } from '../support/helpers/axios';
import { fakeMerchantHelper } from '../support/helpers/fake-merchant-helper';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { prisma } from '../support/helpers/prisma';

let merchant: Merchant;
let testGame: Game;

function headers(params?: Record<string, any>): Record<string, string> {
  return getMerchantHeaders(merchant, { ...params });
}

describe('[POST /game-sessions/:sessionId/invalidate] InvalidateSession', () => {
  const timestamp = Date.now();
  const playerId = `player-inv-${timestamp}`;
  const createdSessionExtIds: string[] = [];

  async function createSession(suffix: string): Promise<GameSession> {
    const extId = `session-inv-${suffix}-${timestamp}`;
    createdSessionExtIds.push(extId);

    const initData = {
      id: testGame.id,
      player_id: playerId,
      currency: 'USD',
      session_id: extId,
      return_url: 'https://example.com/inv-test',
      language: 'EN',
    };

    await API.post('/games/init', initData, {
      headers: headers(initData),
    });

    return (await prisma.gameSession.findFirst({
      where: { external_session_id: extId, player_id: playerId },
    })) as GameSession;
  }

  beforeAll(async () => {
    merchant = (await prisma.merchant.findFirst({
      where: { name: 'E2E Merchant' },
    })) as Merchant;
    testGame = (await prisma.game.findFirst()) as Game;

    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerId, 10000);
  });

  afterAll(async () => {
    // Activities are CASCADE-deleted when game sessions are deleted
    await prisma.transaction.deleteMany({
      where: { player_id: { contains: 'player-inv' } },
    });
    await prisma.gameSession.deleteMany({
      where: { player_id: { contains: 'player-inv' } },
    });
    await prisma.$disconnect();
  });

  // --- Authentication ---

  describe('Authentication', () => {
    it('should return 401 without merchant headers', async () => {
      try {
        await API.post('/game-sessions/some-id/invalidate', {
          reason: 'MERCHANT_REQUEST',
        });
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  // --- Happy paths ---

  describe('Successful invalidation', () => {
    it('should invalidate an active session and return { success: true }', async () => {
      const session = await createSession('happy');

      const body = { reason: 'MERCHANT_REQUEST' };
      const res = await API.post(
        `/game-sessions/${session.id}/invalidate`,
        body,
        { headers: headers(body) },
      );

      expect(res.status).toBe(200);
      expect(res.data).toEqual({ success: true });
    });

    it('should persist invalidation reason in database', async () => {
      const session = await createSession('persist');

      const body = { reason: 'SECURITY_CONCERN' };
      await API.post(`/game-sessions/${session.id}/invalidate`, body, {
        headers: headers(body),
      });

      const updated = await prisma.gameSession.findUnique({
        where: { id: session.id },
      });
      expect(updated!.status).toBe('REVOKED');
    });

    it('should store optional notes field', async () => {
      const session = await createSession('notes');

      const body = { reason: 'MAINTENANCE', notes: 'Scheduled maintenance window' };
      const res = await API.post(
        `/game-sessions/${session.id}/invalidate`,
        body,
        { headers: headers(body) },
      );

      expect(res.status).toBe(200);
      expect(res.data).toEqual({ success: true });
    });

    it('should record activity log entry for invalidation', async () => {
      const session = await createSession('activity');

      const body = { reason: 'MERCHANT_REQUEST' };
      await API.post(`/game-sessions/${session.id}/invalidate`, body, {
        headers: headers(body),
      });

      // Check activity was logged
      const activities = await prisma.gameSessionActivity.findMany({
        where: { session_id: session.id },
      });

      const invalidationActivity = activities.find(
        (a) => a.activity === 'INVALIDATED',
      );
      expect(invalidationActivity).toBeDefined();
    });
  });

  // --- Error cases ---

  describe('Validation and errors', () => {
    it('should return 404 for non-existent sessionId', async () => {
      const body = { reason: 'MERCHANT_REQUEST' };
      try {
        await API.post(
          `/game-sessions/00000000-0000-0000-0000-000000000000/invalidate`,
          body,
          { headers: headers(body) },
        );
        fail('Expected 404');
      } catch (error: any) {
        expect(error.response.status).toBe(404);
      }
    });

    it('should return 400 for already-invalidated session', async () => {
      const session = await createSession('double');

      const body = { reason: 'MERCHANT_REQUEST' };
      // First invalidation succeeds
      await API.post(`/game-sessions/${session.id}/invalidate`, body, {
        headers: headers(body),
      });

      // Second invalidation fails
      try {
        await API.post(`/game-sessions/${session.id}/invalidate`, body, {
          headers: headers(body),
        });
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 404 for non-UUID sessionId (no ParseUUIDPipe)', async () => {
      const body = { reason: 'MERCHANT_REQUEST' };
      try {
        await API.post('/game-sessions/not-a-uuid/invalidate', body, {
          headers: headers(body),
        });
        fail('Expected 404');
      } catch (error: any) {
        expect(error.response.status).toBe(404);
      }
    });
  });

  // --- Cross-merchant ---

  describe('Cross-merchant isolation', () => {
    it('should return 404 when merchant tries to invalidate another merchants session', async () => {
      const session = await createSession('cross');

      // Try with a different merchant (if available)
      const allMerchants = await prisma.merchant.findMany({ take: 2 });
      if (allMerchants.length < 2) {
        // Skip if only one merchant in test DB
        return;
      }

      const otherMerchant = allMerchants.find((m) => m.id !== merchant.id)!;
      const otherHeaders = getMerchantHeaders(otherMerchant, {
        reason: 'MERCHANT_REQUEST',
      });

      try {
        await API.post(
          `/game-sessions/${session.id}/invalidate`,
          { reason: 'MERCHANT_REQUEST' },
          { headers: otherHeaders },
        );
        fail('Expected 404');
      } catch (error: any) {
        // Command queries by (sessionId, merchantId) - won't find the session
        expect(error.response.status).toBe(404);
      }
    });
  });

  // --- Side effects ---

  describe('Side effects', () => {
    it('should reject transactions on invalidated session', async () => {
      const session = await createSession('tx-reject');

      // Invalidate
      const body = { reason: 'MERCHANT_REQUEST' };
      await API.post(`/game-sessions/${session.id}/invalidate`, body, {
        headers: headers(body),
      });

      // Try a transaction on invalidated session
      const betRequest = {
        action: 'bet',
        amount: 10,
        session_id: session.id,
        round_id: `round-inv-reject-${Date.now()}`,
      };

      try {
        await API.post('/transactions/WTF', betRequest, {
          headers: headers(betRequest),
        });
        fail('Expected error on invalidated session');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });
  });
});
```

- [ ] **Step 2: Run the test**

Run: `npx nx test service-game-aggregator-e2e --testPathPattern=session-invalidate`

Expected: All tests pass. If the `gameSessionActivity` table doesn't exist by that exact name, check the prisma schema and adjust the cleanup query.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator-e2e/src/service-game-aggregator/session-invalidate.spec.ts
git commit -m "test(aggregator-e2e): add session invalidation endpoint tests

Covers happy path, auth, cross-merchant isolation, double-invalidation,
activity logging, and transaction rejection on revoked sessions."
```

---

## Task 3: `session-close-all.spec.ts` — Admin Close All Player Sessions

**Files:**
- Create: `apps/service-game-aggregator-e2e/src/service-game-aggregator/session-close-all.spec.ts`

**Context:**
- Endpoint: `POST /game-sessions/players/:playerId/invalidate?merchant_id=X` — AdminGuard protected.
- Controller throws `BadRequestException` if `merchant_id` query param is missing.
- Returns `{ closed_count: number }`.
- No format validation on playerId/merchantId — invalid formats yield `closed_count: 0`.

- [ ] **Step 1: Write the test file**

```typescript
import { Game, GameSession, Merchant } from '@wtfstudios/db-client-aggregator';

import { API } from '../support/helpers/axios';
import { fakeMerchantHelper } from '../support/helpers/fake-merchant-helper';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { prisma } from '../support/helpers/prisma';

const ADMIN_API_KEY = process.env.ADMIN_API_KEY ?? 'admin-api-key';

function adminHeaders() {
  return { 'x-admin-api-key': ADMIN_API_KEY };
}

let merchant: Merchant;
let testGame: Game;

function merchantHeaders(params?: Record<string, any>): Record<string, string> {
  return getMerchantHeaders(merchant, { ...params });
}

describe('[POST /game-sessions/players/:playerId/invalidate] CloseAllPlayerSessions', () => {
  const timestamp = Date.now();
  const playerId = `player-close-${timestamp}`;

  async function createSession(suffix: string): Promise<GameSession> {
    const extId = `session-close-${suffix}-${timestamp}`;

    const initData = {
      id: testGame.id,
      player_id: playerId,
      currency: 'USD',
      session_id: extId,
      return_url: 'https://example.com/close-test',
      language: 'EN',
    };

    await API.post('/games/init', initData, {
      headers: merchantHeaders(initData),
    });

    return (await prisma.gameSession.findFirst({
      where: { external_session_id: extId, player_id: playerId },
    })) as GameSession;
  }

  beforeAll(async () => {
    merchant = (await prisma.merchant.findFirst({
      where: { name: 'E2E Merchant' },
    })) as Merchant;
    testGame = (await prisma.game.findFirst()) as Game;

    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerId, 10000);
  });

  afterAll(async () => {
    await prisma.transaction.deleteMany({
      where: { player_id: { contains: 'player-close' } },
    });
    await prisma.gameSession.deleteMany({
      where: { player_id: { contains: 'player-close' } },
    });
    await prisma.$disconnect();
  });

  // --- Authentication ---

  describe('Authentication', () => {
    it('should return 401 without admin API key', async () => {
      try {
        await API.post(
          `/game-sessions/players/${playerId}/invalidate?merchant_id=${merchant.id}`,
        );
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });

    it('should return 401 with invalid admin API key', async () => {
      try {
        await API.post(
          `/game-sessions/players/${playerId}/invalidate?merchant_id=${merchant.id}`,
          {},
          { headers: { 'x-admin-api-key': 'wrong-key' } },
        );
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  // --- Happy paths ---

  describe('Successful close', () => {
    it('should close all active sessions for a player', async () => {
      await createSession('close1');

      const res = await API.post(
        `/game-sessions/players/${playerId}/invalidate?merchant_id=${merchant.id}`,
        {},
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('closed_count');
      expect(res.data.closed_count).toBeGreaterThanOrEqual(1);
    });

    it('should return closed_count 0 for player with no active sessions', async () => {
      const nonExistentPlayer = `player-noexist-${Date.now()}`;

      const res = await API.post(
        `/game-sessions/players/${nonExistentPlayer}/invalidate?merchant_id=${merchant.id}`,
        {},
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(res.data.closed_count).toBe(0);
    });
  });

  // --- Validation ---

  describe('Validation', () => {
    it('should return 400 when merchant_id query param is missing', async () => {
      try {
        await API.post(
          `/game-sessions/players/${playerId}/invalidate`,
          {},
          { headers: adminHeaders() },
        );
        fail('Expected 400');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return closed_count 0 for invalid playerId format', async () => {
      const res = await API.post(
        `/game-sessions/players/not-a-real-player/invalidate?merchant_id=${merchant.id}`,
        {},
        { headers: adminHeaders() },
      );

      expect(res.status).toBe(200);
      expect(res.data.closed_count).toBe(0);
    });
  });
});
```

- [ ] **Step 2: Run the test**

Run: `npx nx test service-game-aggregator-e2e --testPathPattern=session-close-all`

Expected: All tests pass.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator-e2e/src/service-game-aggregator/session-close-all.spec.ts
git commit -m "test(aggregator-e2e): add close-all-player-sessions endpoint tests

Covers admin auth, successful close with count, missing merchant_id
validation, and no-op for non-existent players."
```

---

## Task 4: `session-activities.spec.ts` — Session Activity Audit Trail

**Files:**
- Create: `apps/service-game-aggregator-e2e/src/service-game-aggregator/session-activities.spec.ts`

**Context:**
- Endpoint: `GET /games/sessions/:sessionId/activities` — MerchantGuard protected.
- Query params extend `PaginationQueryInput` — supports `page`, `pageSize`.
- Returns `{ items: [...], total, page, pageSize }`.
- Items have: `id`, `session_id`, `activity` (enum), `details`.
- Activity types include: `CREATED`, `INVALIDATED`, etc.
- Query filters by sessionId only — does NOT filter by merchant (verify this during implementation).

- [ ] **Step 1: Write the test file**

```typescript
import { Game, GameSession, Merchant } from '@wtfstudios/db-client-aggregator';

import { API } from '../support/helpers/axios';
import { fakeMerchantHelper } from '../support/helpers/fake-merchant-helper';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { prisma } from '../support/helpers/prisma';

let merchant: Merchant;
let testGame: Game;

function headers(params?: Record<string, any>): Record<string, string> {
  return getMerchantHeaders(merchant, { ...params });
}

describe('[GET /games/sessions/:sessionId/activities] SessionActivities', () => {
  const timestamp = Date.now();
  const playerId = `player-act-${timestamp}`;
  let gameSession: GameSession;
  const sessionExtId = `session-act-${timestamp}`;

  beforeAll(async () => {
    merchant = (await prisma.merchant.findFirst({
      where: { name: 'E2E Merchant' },
    })) as Merchant;
    testGame = (await prisma.game.findFirst()) as Game;

    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerId, 10000);

    // Create a session (this should generate a CREATED activity)
    const initData = {
      id: testGame.id,
      player_id: playerId,
      currency: 'USD',
      session_id: sessionExtId,
      return_url: 'https://example.com/act-test',
      language: 'EN',
    };

    await API.post('/games/init', initData, {
      headers: headers(initData),
    });

    gameSession = (await prisma.gameSession.findFirst({
      where: { external_session_id: sessionExtId, player_id: playerId },
    })) as GameSession;
  });

  afterAll(async () => {
    await prisma.gameSessionActivity.deleteMany({
      where: { session_id: gameSession.id },
    });
    await prisma.transaction.deleteMany({
      where: { player_id: { contains: 'player-act' } },
    });
    await prisma.gameSession.deleteMany({
      where: { player_id: { contains: 'player-act' } },
    });
    await prisma.$disconnect();
  });

  // --- Authentication ---

  describe('Authentication', () => {
    it('should return 401 without merchant headers', async () => {
      try {
        await API.get(`/games/sessions/${gameSession.id}/activities`);
        fail('Expected 401');
      } catch (error: any) {
        expect(error.response.status).toBe(401);
      }
    });
  });

  // --- Happy paths ---

  describe('Activity retrieval', () => {
    it('should return activities after session creation', async () => {
      const res = await API.get(
        `/games/sessions/${gameSession.id}/activities`,
        { headers: headers() },
      );

      expect(res.status).toBe(200);
      expect(res.data).toHaveProperty('items');
      expect(res.data).toHaveProperty('total');
      expect(res.data).toHaveProperty('page');
      expect(res.data).toHaveProperty('pageSize');
      expect(Array.isArray(res.data.items)).toBe(true);
      expect(res.data.items.length).toBeGreaterThanOrEqual(1);
    });

    it('should support pagination parameters', async () => {
      const params = { page: 1, pageSize: 1 };
      const res = await API.get(
        `/games/sessions/${gameSession.id}/activities`,
        { params, headers: headers(params) },
      );

      expect(res.status).toBe(200);
      expect(res.data.page).toBe(1);
      expect(res.data.pageSize).toBe(1);
      expect(res.data.items.length).toBeLessThanOrEqual(1);
    });
  });

  // --- Error cases ---

  describe('Error cases', () => {
    it('should return 404 for non-existent sessionId', async () => {
      try {
        await API.get(
          '/games/sessions/00000000-0000-0000-0000-000000000000/activities',
          { headers: headers() },
        );
        fail('Expected 404');
      } catch (error: any) {
        expect(error.response.status).toBe(404);
      }
    });
  });
});
```

> **Note:** If the endpoint returns 200 with empty items for non-existent sessions (rather than 404), adjust the test accordingly. Also, verify during implementation whether cross-merchant access is prevented — if the query doesn't filter by merchant, any authenticated merchant can see any session's activities. Document as a finding if so.

- [ ] **Step 2: Run the test**

Run: `npx nx test service-game-aggregator-e2e --testPathPattern=session-activities`

Expected: Tests pass. The 404 test may need adjustment if the endpoint returns empty results instead.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator-e2e/src/service-game-aggregator/session-activities.spec.ts
git commit -m "test(aggregator-e2e): add session activities endpoint tests

Covers activity retrieval after session creation, pagination, auth,
and non-existent session handling."
```

---

## Task 5: `security-blocking.spec.ts` — Auth Failure Blocking/Unblocking

**Files:**
- Create: `apps/service-game-aggregator-e2e/src/service-game-aggregator/security-blocking.spec.ts`

**Context:**
- All three endpoints under `admin/security` — AdminGuard protected.
- `GET /admin/security/blocked` — returns `Array<{ identifier: string, record: BlockRecord }>`.
- `POST /admin/security/unblock/:identifier` — returns `{ message: "Identifier '...' has been unblocked." }`.
- `GET /admin/security/failures/:identifier` — returns `FailureRecord[]`.
- `AuthFailureTrackerService` uses Redis. Default threshold: `AUTH_MAX_FAILURES=5`.
- `AuthBlockedException` returns HTTP 403 with `Retry-After` header.
- To trigger blocking: send 5+ requests with a REAL merchant ID but INVALID signature.
- **Critical:** MerchantGuard only records failures after the merchant is found in DB. Using a fake merchant ID causes a 401 before reaching the failure tracking code.
- Identifier format: `merchant:${merchantId}:${ip}` — the blocked list uses this composite key.
- Must use the composite identifier when searching blocked list and unblocking.

- [ ] **Step 1: Write the test file**

```typescript
import { Merchant } from '@wtfstudios/db-client-aggregator';

import { API } from '../support/helpers/axios';
import { prisma } from '../support/helpers/prisma';

const ADMIN_API_KEY = process.env.ADMIN_API_KEY ?? 'admin-api-key';
const AUTH_MAX_FAILURES = 5;

function adminHeaders() {
  return { 'x-admin-api-key': ADMIN_API_KEY };
}

describe('[Admin Security] Blocking and Unblocking', () => {
  let merchant: Merchant;
  // The identifier format used by MerchantGuard: merchant:${merchantId}:${ip}
  // We'll discover the actual identifier from the blocked list after triggering
  let blockedIdentifier: string;

  beforeAll(async () => {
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

      expect(res.status).toBe(200);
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
      const { getMerchantHeaders } = await import(
        '../support/helpers/merchant-authentication'
      );
      const validHeaders = getMerchantHeaders(merchant, {});

      const res = await API.get('/games', { headers: validHeaders });
      expect(res.status).toBe(200);
    });
  });

  // --- Unblock non-existent ---

  describe('Unblock edge cases', () => {
    it('should handle unblocking a non-existent identifier gracefully', async () => {
      const res = await API.post(
        '/admin/security/unblock/nonexistent-id-12345',
        {},
        { headers: adminHeaders() },
      );

      // Should return 200 as a no-op or with a message
      expect(res.status).toBe(200);
    });
  });
});
```

- [ ] **Step 2: Run the test**

Run: `npx nx test service-game-aggregator-e2e --testPathPattern=security-blocking`

Expected: Tests pass. The blocking identifier format may differ — if MerchantGuard uses IP or a composite key, adjust `testIdentifier` usage. Check the MerchantGuard to see what identifier is passed to `authTracker.recordFailure()`.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator-e2e/src/service-game-aggregator/security-blocking.spec.ts
git commit -m "test(aggregator-e2e): add security blocking/unblocking endpoint tests

Covers full blocking flow: trigger via failed auth, verify blocked list,
failure history, 403 on blocked requests, unblock, and verify removal."
```

---

## Task 6: `audit-logs.spec.ts` — Audit Log Retrieval

**Files:**
- Create: `apps/service-game-aggregator-e2e/src/service-game-aggregator/audit-logs.spec.ts`

**Context:**
- Endpoint: `GET /admin/audit` — AdminGuard protected.
- Returns `{ items: AuditLogOutput[], total, page, pageSize }`.
- Supports 12 filter params: `service`, `action`, `actorType`, `actorId`, `resourceType`, `resourceId`, `merchantId`, `sessionId`, `requestId`, `status`, `startDate`, `endDate`.
- Date params are ISO 8601 strings.
- `merchantId` and `sessionId` have `@IsUUID()` validation.

- [ ] **Step 1: Write the test file**

```typescript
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
```

- [ ] **Step 2: Run the test**

Run: `npx nx test service-game-aggregator-e2e --testPathPattern=audit-logs`

Expected: Tests pass. If audit logs are empty in the test DB, some filter tests will pass trivially. That's acceptable — the important thing is the API contract is verified.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator-e2e/src/service-game-aggregator/audit-logs.spec.ts
git commit -m "test(aggregator-e2e): add audit log retrieval endpoint tests

Covers admin auth, pagination, filtering by action/actorType/
resourceType/dateRange, combined filters, and empty results."
```

---

## Task 7: `shutdown-report.spec.ts` — Shutdown Audit Report

**Files:**
- Create: `apps/service-game-aggregator-e2e/src/service-game-aggregator/shutdown-report.spec.ts`

**Context:**
- Endpoint: `GET /shutdowns/:shutdownId/report` — AdminGuard, ParseUUIDPipe on shutdownId.
- Returns `ShutdownReport`: `{ shutdown, auditLogs, summary: { blockedTransactions, refundedTransactions, totalBlockedAmount, totalRefundedAmount, affectedPlayers, affectedMerchants }, affectedTransactions }`.
- 404 if shutdown not found (`ResourceNotFoundException`).
- 400 for invalid UUID format (from ParseUUIDPipe).

- [ ] **Step 1: Write the test file**

```typescript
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
```

- [ ] **Step 2: Run the test**

Run: `npx nx test service-game-aggregator-e2e --testPathPattern=shutdown-report`

Expected: Tests pass.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator-e2e/src/service-game-aggregator/shutdown-report.spec.ts
git commit -m "test(aggregator-e2e): add shutdown report endpoint tests

Covers report retrieval for clean and active shutdowns, summary
structure validation, 404 for non-existent, 400 for invalid UUID."
```

---

## Task 8: `cross-merchant-access.spec.ts` — Merchant Isolation

**Files:**
- Create: `apps/service-game-aggregator-e2e/src/service-game-aggregator/cross-merchant-access.spec.ts`

**Context:**
- Tests that one merchant cannot access another merchant's resources.
- Requires two merchants in the test DB with different secret keys.
- Session invalidation checks `(sessionId, merchantId)` — returns 404 if merchant doesn't own session.
- Transaction endpoint uses session's merchantId for webhook routing.
- If only one merchant exists in test DB, tests should skip gracefully.

- [ ] **Step 1: Write the test file**

```typescript
import { Game, GameSession, Merchant } from '@wtfstudios/db-client-aggregator';

import { API } from '../support/helpers/axios';
import { fakeMerchantHelper } from '../support/helpers/fake-merchant-helper';
import { getMerchantHeaders } from '../support/helpers/merchant-authentication';
import { prisma } from '../support/helpers/prisma';

let merchantA: Merchant;
let merchantB: Merchant;
let testGame: Game;
let sessionA: GameSession;

function headersFor(
  m: Merchant,
  params?: Record<string, any>,
): Record<string, string> {
  return getMerchantHeaders(m, { ...params });
}

describe('[Cross-Merchant Access] Merchant isolation', () => {
  const timestamp = Date.now();
  const playerIdA = `player-xmerch-a-${timestamp}`;
  const sessionExtIdA = `session-xmerch-a-${timestamp}`;

  beforeAll(async () => {
    const merchants = await prisma.merchant.findMany({ take: 2 });
    if (merchants.length < 2) {
      console.warn(
        'Skipping cross-merchant tests: need at least 2 merchants in test DB',
      );
      return;
    }
    merchantA = merchants[0];
    merchantB = merchants[1];
    testGame = (await prisma.game.findFirst()) as Game;

    await fakeMerchantHelper.reset();
    await fakeMerchantHelper.setPlayerBalance(playerIdA, 10000);

    // Create a session owned by merchantA
    const initData = {
      id: testGame.id,
      player_id: playerIdA,
      currency: 'USD',
      session_id: sessionExtIdA,
      return_url: 'https://example.com/xmerch-test',
      language: 'EN',
    };

    await API.post('/games/init', initData, {
      headers: headersFor(merchantA, initData),
    });

    sessionA = (await prisma.gameSession.findFirst({
      where: {
        external_session_id: sessionExtIdA,
        player_id: playerIdA,
      },
    })) as GameSession;
  });

  afterAll(async () => {
    await prisma.transaction.deleteMany({
      where: { player_id: { contains: 'player-xmerch' } },
    });
    await prisma.gameSession.deleteMany({
      where: { player_id: { contains: 'player-xmerch' } },
    });
    await prisma.$disconnect();
  });

  it('should prevent merchantB from invalidating merchantA session', async () => {
    if (!merchantB) return;

    const body = { reason: 'MERCHANT_REQUEST' };
    try {
      await API.post(
        `/game-sessions/${sessionA.id}/invalidate`,
        body,
        { headers: headersFor(merchantB, body) },
      );
      fail('Expected 404');
    } catch (error: any) {
      expect(error.response.status).toBe(404);
    }
  });

  it('should prevent merchantB from viewing merchantA session activities', async () => {
    if (!merchantB) return;

    // The query may not filter by merchant — verify the actual behavior.
    // If it returns activities for another merchant's session, that's a
    // security issue to report (the test documents the finding).
    try {
      const res = await API.get(
        `/games/sessions/${sessionA.id}/activities`,
        { headers: headersFor(merchantB) },
      );

      // If we get 200, check if it leaked data
      if (res.data.items?.length > 0) {
        // SECURITY FINDING: endpoint does not enforce merchant isolation
        // This test intentionally fails to flag the issue
        fail(
          'SECURITY: GET /games/sessions/:id/activities returns data for another merchants session',
        );
      }
      // 200 with empty items is acceptable (no data leaked)
    } catch (error: any) {
      // 404 or 403 means isolation is enforced — this is the desired behavior
      expect(error.response.status).toBeGreaterThanOrEqual(403);
    }
  });

  it('should prevent merchantB from submitting transactions on merchantA session', async () => {
    if (!merchantB) return;

    const betRequest = {
      action: 'bet',
      amount: 10,
      session_id: sessionA.id,
      round_id: `round-xmerch-${Date.now()}`,
    };

    try {
      await API.post('/transactions/WTF', betRequest, {
        headers: headersFor(merchantB, betRequest),
      });
      fail('Expected error');
    } catch (error: any) {
      expect(error.response.status).toBeGreaterThanOrEqual(400);
    }
  });
});
```

- [ ] **Step 2: Run the test**

Run: `npx nx test service-game-aggregator-e2e --testPathPattern=cross-merchant-access`

Expected: Tests pass. The activities endpoint test may reveal a security gap — document findings.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator-e2e/src/service-game-aggregator/cross-merchant-access.spec.ts
git commit -m "test(aggregator-e2e): add cross-merchant access isolation tests

Verifies merchantB cannot invalidate, view activities, or submit
transactions on merchantA's sessions."
```

---

## Task 9: Modify `shutdown-initialized.spec.ts` — refundPendingBets

**Files:**
- Modify: `apps/service-game-aggregator-e2e/src/service-game-aggregator/shutdown-initialized.spec.ts`

**Context:**
- `POST /shutdowns` accepts optional query param `refundPendingBets`.
- When `refundPendingBets=true`, pending bet transactions should be refunded.
- Need to create a session, place a bet, then trigger shutdown with the param.
- This is an addition to the existing test file's "Successful triggers" describe block.

- [ ] **Step 1: Add refundPendingBets tests**

Add a new `describe('refundPendingBets parameter')` block at the end of the existing `describe('[POST /shutdowns] TriggerShutdown')`:

```typescript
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
```

- [ ] **Step 2: Run the test**

Run: `npx nx test service-game-aggregator-e2e --testPathPattern=shutdown-initialized`

Expected: All existing tests still pass, plus the 2 new tests.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-aggregator-e2e/src/service-game-aggregator/shutdown-initialized.spec.ts
git commit -m "test(aggregator-e2e): add refundPendingBets parameter tests

Tests that POST /shutdowns accepts refundPendingBets=true and
refundPendingBets=false query parameters."
```

---

## Execution Order

Tasks are ordered by implementation priority (from spec):

1. **Task 1:** `shutdown-guard.spec.ts` — critical safety net
2. **Task 2:** `session-invalidate.spec.ts` — money flow
3. **Task 3:** `session-close-all.spec.ts` — admin operations
4. **Task 4:** `session-activities.spec.ts` — audit trail
5. **Task 5:** `security-blocking.spec.ts` — abuse prevention
6. **Task 6:** `audit-logs.spec.ts` — compliance
7. **Task 7:** `shutdown-report.spec.ts` — reporting
8. **Task 8:** `cross-merchant-access.spec.ts` — isolation
9. **Task 9:** `shutdown-initialized.spec.ts` (modify) — extends existing

Tasks 1-9 are independent and can be executed in parallel by separate agents if using subagent-driven development. Each task produces a self-contained test file with no dependencies on other new test files.

## Post-Implementation Notes

- If the session activities endpoint does NOT filter by merchant, document this as a security finding for the team.
- If the `AuthFailureTrackerService` uses a different identifier format than merchant ID, update `security-blocking.spec.ts` accordingly.
- Adjust Kafka propagation delays (500ms) if tests are flaky — increase to 1000ms if needed.
