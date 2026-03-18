# Rate Limit: Switch from Per-Minute to Per-Second Window

## Problem

Auto-play game sessions fire ~6 play requests per second. The current rate limit of 60 requests per 60-second sliding window allows bursts that exhaust the entire budget in ~10 seconds, blocking the player for the remaining ~50 seconds with `TooManyRequestsException`.

Additionally, the per-minute merchant limits don't scale well: a single player at full auto-play speed consumes 30% of the merchant per-endpoint budget (180/600) and 54% of the global merchant budget when accounting for all endpoint calls (play + endRound + event).

## Solution

Switch the sliding window from 60 seconds to 1 second and adjust all limit values to control burst rate directly.

## New Limit Values

| Limit | Old (per 60s) | New (per 1s) | Env Var |
|-------|--------------|-------------|---------|
| Player per endpoint | 60 | 10 | `RATE_LIMIT_PLAYER_LIMIT` |
| Merchant per endpoint | 600 | 1000 | `RATE_LIMIT_MERCHANT_LIMIT` |
| Merchant global | 1000 | 5000 | `RATE_LIMIT_MERCHANT_GLOBAL_LIMIT` |
| IP (unauth) | 30 | 5 | `RATE_LIMIT_IP_LIMIT` |
| Window | 60s | 1s | `RATE_LIMIT_WINDOW_SEC` |

### Rationale

- **Player: 10/sec** -- covers 6 rounds/sec auto-play with headroom.
- **Merchant per-endpoint: 1000/sec** -- supports ~100 concurrent users at 10 req/s each.
- **Merchant global: 5000/sec** -- each round generates ~3 requests (play + endRound + event), so 100 users x ~30 req/s = 3000, with headroom.
- **IP: 5/sec** -- tight limit for unauthenticated endpoints (e.g. authenticate).

## Approach

Update env defaults AND hardcoded fallback defaults in the code. The sliding window algorithm in `RateLimiterService` is window-agnostic -- it works identically with `windowSec=1`. No architectural changes needed.

## Files to Change

### 1. Environment files (value changes only)

- `.env` -- update 5 rate limit variables
- `.env.example` -- update 5 rate limit variables and comments
- `.env.test` -- update 5 rate limit variables

### 2. Decorator (JSDoc only)

- `apps/service-game-gateway/src/common/infrastructure/decorators/rate-limit.decorator.ts` -- update default values in comments

### 3. Interceptor (hardcoded fallback defaults)

- `apps/service-game-gateway/src/common/infrastructure/interceptors/rate-limit.interceptor.ts` -- change fallback defaults:
  - `RATE_LIMIT_WINDOW_SEC`: 60 -> 1
  - `RATE_LIMIT_PLAYER_LIMIT`: 60 -> 10
  - `RATE_LIMIT_MERCHANT_LIMIT`: 600 -> 1000
  - `RATE_LIMIT_MERCHANT_GLOBAL_LIMIT`: 1000 -> 5000
  - `RATE_LIMIT_IP_LIMIT`: 30 -> 5

### 4. Interceptor tests (expected defaults)

- `apps/service-game-gateway/src/common/infrastructure/interceptors/rate-limit.interceptor.spec.ts` -- update test assertions for new default values

### No changes needed

- `libs/common/src/infrastructure/services/rate-limiter.service.ts` -- algorithm is window-agnostic
- `libs/common/src/infrastructure/services/rate-limiter.service.spec.ts` -- tests pass arbitrary config
- `apps/service-game-gateway-e2e/src/simulations/rtp-simulation.ts` -- `SESSION_RATE_LIMIT=25` is session creation pacing, unrelated to rate limiting

## Redis Behavior

- Sorted set entries expire after 1000ms instead of 60000ms. Sets stay tiny (max ~10 entries per player key vs ~60 before).
- TTL safety net (`pexpire`) becomes 2000ms. Better for Redis memory.
- Rejected entry cleanup unchanged -- denied requests removed via `zrem`.
- `retryAfterSeconds` will be 0 or 1 second. Clients unblock much faster than the old 60s wait.

## Deployment

- Config-driven -- can be deployed via env var update alone, even without code deploy.
- Code deploy updates fallback defaults so new instances without env vars get correct behavior.

## Rollback

- Revert env vars to old values.
- Redis keys auto-expire within 2 seconds -- no stale state after rollback.

## Testing

- Run `npx nx test service-game-gateway` to verify interceptor tests pass with updated defaults.
- Manual verification on stage: confirm auto-play no longer hits rate limits.
