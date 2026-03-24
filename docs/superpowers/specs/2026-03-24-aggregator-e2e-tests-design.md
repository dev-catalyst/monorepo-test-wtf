# Aggregator Service E2E Test Coverage Expansion

## Context

The `service-game-aggregator` has 19 API endpoints. 13 have some e2e coverage, but 6 have zero tests. Additionally, critical cross-cutting behaviors (ShutdownGuard, cross-merchant isolation, rate limiting) are untested. This spec defines new e2e tests to close those gaps.

## Scope

- **In scope:** 8 new test files, 1 modification to existing file, ~68 new test scenarios
- **Out of scope:** Gateway and league-management e2e tests, unit tests, Kafka consumer tests, performance/load tests

## Test Infrastructure

- All tests use existing helpers: `axios`, `getMerchantHeaders()`, `fake-merchant-helper`, `prisma`
- Admin endpoints use header `x-admin-api-key: admin-api-key` (from `.env.test`)
- Tests run against the aggregator service at `http://localhost:{port}/api`
- Cleanup in `afterAll` hooks following existing patterns
- Error status tests follow the axios pattern: `try { await api.post(...); fail('Expected error') } catch (e) { expect(e.response.status).toBe(xxx) }`

---

## Test Files

### 1. `session-invalidate.spec.ts`

**Endpoint:** `POST /game-sessions/{sessionId}/invalidate` (MerchantGuard)

| # | Scenario | Expected |
|---|----------|----------|
| 1 | Invalidate an active session | 200, returns `{ success: true }` |
| 2 | Invalidation reason is persisted in DB | DB record matches request |
| 3 | Optional `notes` field is stored | DB record includes notes |
| 4 | Activity log records the invalidation event | Activity entry created |
| 5 | 401 without merchant headers | Unauthorized |
| 6 | 403 when merchant A invalidates merchant B's session | Forbidden |
| 7 | 404 for non-existent sessionId | Not found |
| 8 | 400 for already-invalidated session | Bad request |
| 9 | Non-existent sessionId format (non-UUID) | 404 (no ParseUUIDPipe on this endpoint) |
| 10 | Subsequent transactions on invalidated session fail | Error response |

> **Note:** Verify during implementation whether pending BET transactions are refunded on invalidation (via downstream event handler). If confirmed, add a scenario for it.

### 2. `session-close-all.spec.ts`

**Endpoint:** `POST /game-sessions/players/{playerId}/invalidate?merchant_id=X` (AdminGuard)

| # | Scenario | Expected |
|---|----------|----------|
| 1 | Close all active sessions for a player | 200 with `closed_count` |
| 2 | Multiple sessions across different games all closed | All sessions invalidated |
| 3 | 401 without admin API key | Unauthorized |
| 4 | 401 with invalid admin API key | Unauthorized |
| 5 | Player with no active sessions | 200 with `closed_count: 0` |
| 6 | 400 when `merchant_id` query param missing | Bad request |
| 7 | Invalid playerId/merchantId formats | 200 with `closed_count: 0` (no format validation) |

### 3. `session-activities.spec.ts`

**Endpoint:** `GET /games/sessions/{sessionId}/activities` (MerchantGuard)

| # | Scenario | Expected |
|---|----------|----------|
| 1 | Returns activity trail after session init | At least one "created" activity |
| 2 | Returns activities after bet/win transactions | Transaction activities present |
| 3 | Pagination works (page, pageSize params) | Correct page of results |
| 4 | 401 without merchant headers | Unauthorized |
| 5 | Merchant can only see own session activities | Verify: query may not filter by merchant (see note below) |
| 6 | 404 for non-existent sessionId | Not found |
| 7 | Empty activities for session with none | Empty array |

> **Note:** Verify during implementation whether the `ListGameSessionActivitiesQuery` filters by merchant. If it only filters by sessionId, cross-merchant access is possible and this becomes a bug to report rather than a test expectation.

### 4. `security-blocking.spec.ts`

**Endpoints:** `GET /admin/security/blocked`, `POST /admin/security/unblock/{identifier}`, `GET /admin/security/failures/{identifier}` (all AdminGuard)

| # | Scenario | Expected |
|---|----------|----------|
| 1 | Trigger blocking via repeated failed auth attempts | Identifier becomes blocked |
| 2 | `GET /blocked` returns the blocked identifier | Identifier in list |
| 3 | `GET /failures/{identifier}` returns failure history | Array with timestamps and reasons |
| 4 | `POST /unblock/{identifier}` succeeds | 200 |
| 5 | After unblock, identifier not in `GET /blocked` | Empty or without identifier |
| 6 | After unblock, merchant can authenticate again | Successful auth |
| 7 | All three endpoints return 401 without admin API key | Unauthorized |
| 8 | `GET /blocked` with nothing blocked | Empty array |
| 9 | `POST /unblock` for non-existent identifier | 404 or no-op 200 |
| 10 | `GET /failures` for identifier with no history | Empty array |
| 11 | Blocked merchant gets `AuthBlockedException` on auth attempts | Verify exact HTTP status during implementation (likely 403 or 429) |

### 5. `audit-logs.spec.ts`

**Endpoint:** `GET /admin/audit` (AdminGuard)

| # | Scenario | Expected |
|---|----------|----------|
| 1 | Returns paginated audit log entries | Array with entries |
| 2 | Entries created by prior actions (game init, transactions) | Matching entries exist |
| 3 | Default pagination returns first page | Reasonable default page size |
| 4 | Filter by `action` | Only matching entries |
| 5 | Filter by `merchantId` | Scoped to merchant |
| 6 | Filter by `sessionId` | Scoped to session |
| 7 | Filter by `actorType` | Only matching actor type |
| 8 | Filter by `resourceType` | Only matching resource type |
| 9 | Filter by date range (`startDate`, `endDate`) | Within range only |
| 10 | Combined filters | Intersection of filters |
| 11 | `page` and `pageSize` params work | Correct pagination |
| 12 | No matching entries returns empty result | Empty array, count 0 |
| 13 | 401 without admin API key | Unauthorized |

### 6. `shutdown-report.spec.ts`

**Endpoint:** `GET /shutdowns/{shutdownId}/report` (AdminGuard)

| # | Scenario | Expected |
|---|----------|----------|
| 1 | Report after shutdown with blocked bets then lift | Shutdown details + affected txns |
| 2 | Returns summary counts (blockCount, refundCount) | Correct counts |
| 3 | 401 without admin API key | Unauthorized |
| 4 | 404 for non-existent shutdownId | Not found |
| 5 | Invalid shutdownId format (non-UUID) | 400 |
| 6 | Report for shutdown with no affected transactions | Empty affected list |
| 7 | Report for still-active shutdown | Returns partial report |

### 7. `shutdown-guard.spec.ts`

**Cross-cutting:** ShutdownGuard enforcement on `POST /transactions/WTF`

> **Note:** The ShutdownGuard only blocks BET actions (checks `request.body.action`). Non-BET actions (BALANCE, WIN, REFUND) and game init (`POST /games/init`) are not blocked because the guard returns `true` when action is missing or not "BET". Shutdown error response is 503 (`EmergencyShutdownException`).

| # | Scenario | Expected |
|---|----------|----------|
| 1 | SYSTEM shutdown: BET action blocked | 503 shutdown error |
| 2 | SYSTEM shutdown: BALANCE action allowed | Success |
| 3 | SYSTEM shutdown: WIN action allowed | Success |
| 4 | SYSTEM shutdown: REFUND action allowed | Success |
| 5 | GAME shutdown: BET on matching game blocked | 503 shutdown error |
| 6 | GAME shutdown: BET on different game allowed | Success |
| 7 | MERCHANT shutdown: BET from matching merchant blocked | 503 shutdown error |
| 8 | MERCHANT shutdown: BET from different merchant allowed | Success |
| 9 | GAME_MERCHANT shutdown: matching both blocked | 503 shutdown error |
| 10 | GAME_MERCHANT shutdown: matching game, different merchant allowed | Success |
| 11 | GAME_MERCHANT shutdown: matching merchant, different game allowed | Success |
| 12 | After shutdown lifted, all operations resume | Success |

### 8. `cross-merchant-access.spec.ts`

**Cross-cutting:** Merchant isolation across endpoints

| # | Scenario | Expected |
|---|----------|----------|
| 1 | Merchant B cannot fetch Merchant A's session activities | 403 or 404 |
| 2 | Merchant B cannot invalidate Merchant A's session | 403 or 404 |
| 3 | Merchant B cannot submit transactions on Merchant A's session | Error |
| 4 | Each merchant only sees their own games in `GET /games` | Filtered list |
| 5 | Merchant B cannot access Merchant A's game init session | Error |

### 9. Modification: `shutdown-initialized.spec.ts`

**Addition:** `refundPendingBets` query parameter on `POST /shutdowns`

| # | Scenario | Expected |
|---|----------|----------|
| 1 | `refundPendingBets=true` refunds pending bets, balances restored | Transactions refunded |
| 2 | `refundPendingBets=false` (or omitted) leaves pending bets as-is | No refunds |

---

## Implementation Priority

1. **shutdown-guard.spec.ts** — validates the most critical safety net
2. **session-invalidate.spec.ts** — money flow (pending tx refunds)
3. **cross-merchant-access.spec.ts** — security isolation
4. **security-blocking.spec.ts** — abuse prevention
5. **session-close-all.spec.ts** — admin operations
6. **session-activities.spec.ts** — audit trail
7. **shutdown-report.spec.ts** — reporting
8. **audit-logs.spec.ts** — compliance
9. **shutdown-initialized.spec.ts** (modify) — extends existing coverage

## Dependencies

- All tests depend on the aggregator service running with `.env.test` configuration
- Security blocking tests require knowledge of the failure threshold (number of failed attempts before blocking)
- Shutdown guard tests need two merchants and two games seeded in the test DB
- Cross-merchant tests need two distinct merchants with separate secrets for HMAC signing

## Test Data Strategy

- Use existing `fake-merchant-helper` for merchant API simulation
- Use `prisma` helper for direct DB setup/verification
- Each test file seeds its own data in `beforeAll` and cleans up in `afterAll`
- Use unique identifiers (UUID v4) per test run to avoid cross-test contamination
