# Rate Limit Per-Second Window Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Switch rate limiting from 60-second sliding window to 1-second sliding window with adjusted limits to support auto-play burst patterns.

**Architecture:** Config-only change. Update environment variables, hardcoded fallback defaults in the interceptor, JSDoc in the decorator, and test assertions. The sliding window algorithm in `RateLimiterService` is window-agnostic and requires no changes.

**Tech Stack:** NestJS, Redis (ioredis), Jest

**Spec:** `docs/superpowers/specs/2026-03-18-rate-limit-per-second-design.md`

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `.env` | Modify | Local dev rate limit config (add missing vars) |
| `.env.example` | Modify | Documented rate limit config template |
| `.env.test` | Modify | Test environment rate limit config |
| `apps/service-game-gateway/src/common/infrastructure/decorators/rate-limit.decorator.ts` | Modify | JSDoc default values in comments |
| `apps/service-game-gateway/src/common/infrastructure/interceptors/rate-limit.interceptor.ts` | Modify | Hardcoded fallback defaults |
| `apps/service-game-gateway/src/common/infrastructure/interceptors/rate-limit.interceptor.spec.ts` | Modify | Test assertions for defaults |

---

### Task 1: Update environment files

**Files:**
- Modify: `.env` (add rate limit vars — currently missing from this file)
- Modify: `.env.example:35-46`
- Modify: `.env.test:17-23`

- [ ] **Step 1: Update `.env.example`**

Change lines 35-46 from:
```
# Rate limiting (game-gateway)
RATE_LIMIT_ENABLED=true
# Requests per sliding window per player within a merchant (authenticated endpoints)
RATE_LIMIT_PLAYER_LIMIT=60
# Requests per sliding window across all players for a merchant (authenticated endpoints)
RATE_LIMIT_MERCHANT_LIMIT=600
# Global cap across all endpoints for a merchant per window
RATE_LIMIT_MERCHANT_GLOBAL_LIMIT=1000
# Requests per sliding window per IP address (unauthenticated endpoints, e.g. authenticate)
RATE_LIMIT_IP_LIMIT=30
# Sliding window duration in seconds
RATE_LIMIT_WINDOW_SEC=60
```

To:
```
# Rate limiting (game-gateway) — per-second sliding window
RATE_LIMIT_ENABLED=true
# Max requests per second per player within a merchant (authenticated endpoints)
RATE_LIMIT_PLAYER_LIMIT=10
# Max requests per second across all players for a merchant per endpoint (authenticated endpoints)
RATE_LIMIT_MERCHANT_LIMIT=1000
# Global cap per second across all endpoints for a merchant
RATE_LIMIT_MERCHANT_GLOBAL_LIMIT=5000
# Max requests per second per IP address (unauthenticated endpoints, e.g. authenticate)
RATE_LIMIT_IP_LIMIT=5
# Sliding window duration in seconds
RATE_LIMIT_WINDOW_SEC=1
```

- [ ] **Step 2: Update `.env.test`**

Change lines 17-23 from:
```
# Rate limiting (game-gateway)
RATE_LIMIT_ENABLED=true
RATE_LIMIT_PLAYER_LIMIT=60
RATE_LIMIT_MERCHANT_LIMIT=600
RATE_LIMIT_MERCHANT_GLOBAL_LIMIT=1000
RATE_LIMIT_IP_LIMIT=30
RATE_LIMIT_WINDOW_SEC=60
```

To:
```
# Rate limiting (game-gateway) — per-second sliding window
RATE_LIMIT_ENABLED=true
RATE_LIMIT_PLAYER_LIMIT=10
RATE_LIMIT_MERCHANT_LIMIT=1000
RATE_LIMIT_MERCHANT_GLOBAL_LIMIT=5000
RATE_LIMIT_IP_LIMIT=5
RATE_LIMIT_WINDOW_SEC=1
```

- [ ] **Step 3: Add rate limit vars to `.env`**

The `.env` file currently has no `RATE_LIMIT_*` variables. Add the following block (e.g. after the `ZOOKEEPER` section around line 38):

```
# Rate limiting (game-gateway) — per-second sliding window
RATE_LIMIT_ENABLED=true
RATE_LIMIT_PLAYER_LIMIT=10
RATE_LIMIT_MERCHANT_LIMIT=1000
RATE_LIMIT_MERCHANT_GLOBAL_LIMIT=5000
RATE_LIMIT_IP_LIMIT=5
RATE_LIMIT_WINDOW_SEC=1
```

- [ ] **Step 4: Commit**

```bash
git add .env .env.example .env.test
git commit -m "feat(rate-limit): update env config to per-second sliding window"
```

---

### Task 2: Update interceptor fallback defaults

**Files:**
- Modify: `apps/service-game-gateway/src/common/infrastructure/interceptors/rate-limit.interceptor.ts:58-128`

- [ ] **Step 1: Update fallback defaults**

Change the following 5 hardcoded defaults in the interceptor:

Line 60 — window default:
```typescript
// OLD
this._configService.get<number>('RATE_LIMIT_WINDOW_SEC', 60);
// NEW
this._configService.get<number>('RATE_LIMIT_WINDOW_SEC', 1);
```

Line 93 — IP limit default:
```typescript
// OLD
this._configService.get<number>('RATE_LIMIT_IP_LIMIT', 30);
// NEW
this._configService.get<number>('RATE_LIMIT_IP_LIMIT', 5);
```

Line 122 — player limit default:
```typescript
// OLD
this._configService.get<number>('RATE_LIMIT_PLAYER_LIMIT', 60);
// NEW
this._configService.get<number>('RATE_LIMIT_PLAYER_LIMIT', 10);
```

Line 125 — merchant limit default:
```typescript
// OLD
this._configService.get<number>('RATE_LIMIT_MERCHANT_LIMIT', 600);
// NEW
this._configService.get<number>('RATE_LIMIT_MERCHANT_LIMIT', 1000);
```

Line 128 — merchant global limit default:
```typescript
// OLD
this._configService.get<number>('RATE_LIMIT_MERCHANT_GLOBAL_LIMIT', 1000);
// NEW
this._configService.get<number>('RATE_LIMIT_MERCHANT_GLOBAL_LIMIT', 5000);
```

- [ ] **Step 2: Commit**

```bash
git add apps/service-game-gateway/src/common/infrastructure/interceptors/rate-limit.interceptor.ts
git commit -m "feat(rate-limit): update interceptor fallback defaults to per-second values"
```

---

### Task 3: Update decorator JSDoc

**Files:**
- Modify: `apps/service-game-gateway/src/common/infrastructure/decorators/rate-limit.decorator.ts:7-55`

- [ ] **Step 1: Update JSDoc default values**

Update the following comments in `RateLimitMetadata` interface and `RateLimit` function:

Line 17 — `ipLimit`:
```typescript
// OLD
 * Falls back to RATE_LIMIT_IP_LIMIT env var (default: 30).
// NEW
 * Falls back to RATE_LIMIT_IP_LIMIT env var (default: 5).
```

Line 22 — `playerLimit`:
```typescript
// OLD
 * Falls back to RATE_LIMIT_PLAYER_LIMIT env var (default: 60).
// NEW
 * Falls back to RATE_LIMIT_PLAYER_LIMIT env var (default: 10).
```

Line 27 — `merchantLimit`:
```typescript
// OLD
 * Falls back to RATE_LIMIT_MERCHANT_LIMIT env var (default: 600).
// NEW
 * Falls back to RATE_LIMIT_MERCHANT_LIMIT env var (default: 1000).
```

Line 32 — `merchantGlobalLimit`:
```typescript
// OLD
 * Falls back to RATE_LIMIT_MERCHANT_GLOBAL_LIMIT env var (default: 1000).
// NEW
 * Falls back to RATE_LIMIT_MERCHANT_GLOBAL_LIMIT env var (default: 5000).
```

Line 37 — `windowSec`:
```typescript
// OLD
 * Falls back to RATE_LIMIT_WINDOW_SEC env var (default: 60).
// NEW
 * Falls back to RATE_LIMIT_WINDOW_SEC env var (default: 1).
```

Lines 51-55 — `RateLimit` function JSDoc:
```typescript
// OLD
 * - `RATE_LIMIT_PLAYER_LIMIT` (default: 60)
 * - `RATE_LIMIT_MERCHANT_LIMIT` (default: 600)
 * - `RATE_LIMIT_MERCHANT_GLOBAL_LIMIT` (default: 1000)
 * - `RATE_LIMIT_IP_LIMIT` (default: 30, used when `useIp: true`)
 * - `RATE_LIMIT_WINDOW_SEC` (default: 60)
// NEW
 * - `RATE_LIMIT_PLAYER_LIMIT` (default: 10)
 * - `RATE_LIMIT_MERCHANT_LIMIT` (default: 1000)
 * - `RATE_LIMIT_MERCHANT_GLOBAL_LIMIT` (default: 5000)
 * - `RATE_LIMIT_IP_LIMIT` (default: 5, used when `useIp: true`)
 * - `RATE_LIMIT_WINDOW_SEC` (default: 1)
```

- [ ] **Step 2: Commit**

```bash
git add apps/service-game-gateway/src/common/infrastructure/decorators/rate-limit.decorator.ts
git commit -m "docs(rate-limit): update decorator JSDoc defaults to per-second values"
```

---

### Task 4: Update interceptor tests

**Files:**
- Modify: `apps/service-game-gateway/src/common/infrastructure/interceptors/rate-limit.interceptor.spec.ts`

The test file has two categories of values:
1. **Explicit metadata overrides** (lines 51-55, 176, 230, 244-248) — these test the "override" behavior and should keep their original values.
2. **Default fallback assertions** — these verify `configService.get` is called with the correct defaults and must be updated.

- [ ] **Step 1: Update the `metadata` fixture**

The `metadata` fixture at lines 51-55 is used by most tests as an explicit override. Keep the values but change them to the new defaults so the test behavior remains consistent:

```typescript
// OLD (line 51-55)
const metadata: RateLimitMetadata = {
  playerLimit: 60,
  merchantLimit: 600,
  windowSec: 60,
};

// NEW
const metadata: RateLimitMetadata = {
  playerLimit: 10,
  merchantLimit: 1000,
  windowSec: 1,
};
```

- [ ] **Step 2: Update `deniedResult` fixture**

```typescript
// OLD (line 64-69)
const deniedResult = {
  allowed: false,
  remaining: 0,
  resetAt: 1800000000,
  retryAfterSeconds: 60,
};

// NEW
const deniedResult = {
  allowed: false,
  remaining: 0,
  resetAt: 1800000000,
  retryAfterSeconds: 1,
};
```

- [ ] **Step 3: Update "should allow request" test header assertion**

Line 176 — the `X-RateLimit-Limit` value comes from `playerLimit` in metadata:
```typescript
// OLD
expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', 60);
// NEW
expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', 10);
```

- [ ] **Step 4: Update "should check global merchant, per-endpoint merchant, and player limits" test**

Lines 199-216 — the `merchantGlobalLimit` falls back to default since it's not in `metadata`:
```typescript
// OLD (line 202)
limit: 1000,
// NEW
limit: 5000,

// OLD (line 209)
limit: 600,
// NEW
limit: 1000,

// OLD (line 215)
limit: 60,
// NEW
limit: 10,
```

- [ ] **Step 5: Update "should throw when player limit exceeded" test**

Line 230:
```typescript
// OLD
expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 60);
// NEW
expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 1);
```

- [ ] **Step 6: Update "should throw when per-endpoint merchant limit exceeded" test**

Lines 244-248:
```typescript
// OLD (line 246)
expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', 600);
// NEW
expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', 1000);

// OLD (line 248)
expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 60);
// NEW
expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 1);
```

- [ ] **Step 7: Update "should throw when global merchant limit exceeded" test**

Lines 263-266:
```typescript
// OLD (line 264)
expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', 1000);
// NEW
expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', 5000);

// OLD (line 266)
expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 60);
// NEW
expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 1);
```

- [ ] **Step 8: Update IP-based rate limiting default tests**

Line 373 — default IP limit fallback:
```typescript
// OLD
expect(configService.get).toHaveBeenCalledWith('RATE_LIMIT_IP_LIMIT', 30);
// NEW
expect(configService.get).toHaveBeenCalledWith('RATE_LIMIT_IP_LIMIT', 5);
```

Line 375 — default IP limit value:
```typescript
// OLD
expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
  expect.objectContaining({ limit: 30 }),
);
// NEW
expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
  expect.objectContaining({ limit: 5 }),
);
```

Line 391 — explicit override NOT called with old default:
```typescript
// OLD
expect(configService.get).not.toHaveBeenCalledWith('RATE_LIMIT_IP_LIMIT', 30);
// NEW
expect(configService.get).not.toHaveBeenCalledWith('RATE_LIMIT_IP_LIMIT', 5);
```

Line 406 — explicit windowSec override NOT called with old default:
```typescript
// OLD
expect(configService.get).not.toHaveBeenCalledWith('RATE_LIMIT_WINDOW_SEC', 60);
// NEW
expect(configService.get).not.toHaveBeenCalledWith('RATE_LIMIT_WINDOW_SEC', 1);
```

Line 422 — IP rate limit header uses default:
```typescript
// OLD
expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', 30);
// NEW
expect(mockResponse.setHeader).toHaveBeenCalledWith('X-RateLimit-Limit', 5);
```

Line 443 — IP denied Retry-After:
```typescript
// OLD
expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 60);
// NEW
expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 1);
```

- [ ] **Step 9: Update session-based env var fallback tests**

Lines 457-468 — default fallback values:
```typescript
// OLD (line 459)
expect(configService.get).toHaveBeenCalledWith('RATE_LIMIT_PLAYER_LIMIT', 60);
// NEW
expect(configService.get).toHaveBeenCalledWith('RATE_LIMIT_PLAYER_LIMIT', 10);

// OLD (line 463)
expect(configService.get).toHaveBeenCalledWith('RATE_LIMIT_MERCHANT_LIMIT', 600);
// NEW
expect(configService.get).toHaveBeenCalledWith('RATE_LIMIT_MERCHANT_LIMIT', 1000);

// OLD (line 467)
expect(configService.get).toHaveBeenCalledWith('RATE_LIMIT_MERCHANT_GLOBAL_LIMIT', 1000);
// NEW
expect(configService.get).toHaveBeenCalledWith('RATE_LIMIT_MERCHANT_GLOBAL_LIMIT', 5000);
```

Lines 504-515 — explicit override NOT called with old defaults:
```typescript
// OLD (line 506)
expect(configService.get).not.toHaveBeenCalledWith('RATE_LIMIT_PLAYER_LIMIT', 60);
// NEW
expect(configService.get).not.toHaveBeenCalledWith('RATE_LIMIT_PLAYER_LIMIT', 10);

// OLD (line 510)
expect(configService.get).not.toHaveBeenCalledWith('RATE_LIMIT_MERCHANT_LIMIT', 600);
// NEW
expect(configService.get).not.toHaveBeenCalledWith('RATE_LIMIT_MERCHANT_LIMIT', 1000);

// OLD (line 514)
expect(configService.get).not.toHaveBeenCalledWith('RATE_LIMIT_MERCHANT_GLOBAL_LIMIT', 1000);
// NEW
expect(configService.get).not.toHaveBeenCalledWith('RATE_LIMIT_MERCHANT_GLOBAL_LIMIT', 5000);
```

- [ ] **Step 10: Run tests**

```bash
npx nx test service-game-gateway
```

Expected: All rate-limit interceptor tests pass.

- [ ] **Step 11: Commit**

```bash
git add apps/service-game-gateway/src/common/infrastructure/interceptors/rate-limit.interceptor.spec.ts
git commit -m "test(rate-limit): update interceptor test assertions for per-second defaults"
```

---

### Task 5: Verify build

- [ ] **Step 1: Run build**

```bash
npx nx build service-game-gateway
```

Expected: Build succeeds with no errors.

- [ ] **Step 2: Run full test suite**

```bash
npx nx test service-game-gateway
```

Expected: All tests pass.
