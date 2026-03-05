# Shutdown Module

Manages emergency shutdowns of the game platform at four levels of scope. When a shutdown is active, bet placement is blocked for the affected scope. Pending bets can optionally be auto-refunded at trigger time.

---

## Shutdown Levels

| Level | Scope | Required fields |
|---|---|---|
| `SYSTEM` | All games and merchants | — |
| `GAME` | One game across all merchants | `game_id` |
| `MERCHANT` | All games for one merchant | `merchant_id` |
| `GAME_MERCHANT` | One game for one merchant | `game_id` + `merchant_id` |

Only one shutdown may be active per level+scope combination at a time. Attempting to trigger a duplicate throws `409 Conflict`.

---

## Architecture

```
shutdown/
├── shutdown.module.ts
├── domain/
│   ├── entities/shutdown.entity.ts          # Domain entity; owns domain events
│   ├── events/
│   │   ├── shutdown-init.event.ts           # SHUTDOWN_INITIALIZED payload
│   │   └── shutdown-lifted.event.ts         # SHUTDOWN_LIFTED payload
│   └── dtos/
│       ├── shutdown-audit.dto.ts            # Audit types + PendingTransactionResult
│       └── shutdown-history-filters.dto.ts  # History query filters
├── application/
│   ├── commands/
│   │   ├── trigger-shutdown.command.ts      # Initiate shutdown
│   │   ├── lift-shutdown.command.ts         # Remove shutdown
│   │   ├── set-shutdown-cache.command.ts    # Populate in-memory cache (Kafka-driven)
│   │   └── clear-shutdown-cache.command.ts  # Evict cache entry (Kafka-driven)
│   ├── queries/
│   │   ├── get-shutdown-status.query.ts     # Is this game/merchant shut down?
│   │   ├── get-active-shutdowns.query.ts    # List all active shutdowns
│   │   ├── get-shutdown-history.query.ts    # Filterable history
│   │   └── get-shutdown-report.query.ts     # Full audit report for one shutdown
│   ├── services/
│   │   ├── shutdown-audit.service.ts        # Write to audit trail
│   │   └── shutdown-transaction-handler.service.ts  # Block/refund pending bets
│   └── boundaries/
│       ├── shutdown-repository.interface.ts
│       ├── shutdown-audit-repository.interface.ts
│       └── shutdown-affected-transaction-repository.interface.ts
└── infrastructure/
    ├── api/shutdown.controller.ts           # REST endpoints (AdminGuard)
    ├── kafka/shutdown.controller.kafka.ts   # Kafka event consumers
    └── persistence/
        ├── shutdown.repository.ts
        ├── shutdown-audit.repository.ts
        ├── shutdown-affected-transaction.repository.ts
        └── shutdown.mapper.ts
```

All commands and queries are `REQUEST`-scoped and follow the CQRS pattern:
- **Commands** (`Command<TInput, TOutput>`) — run inside a DB transaction, auto-dispatch domain events after commit.
- **Queries** (`Query<TInput, TOutput>`) — read-only, no transaction.

---

## REST API

All endpoints require the `x-admin-key` header (enforced by `AdminGuard`).

### `POST /shutdowns` — Trigger shutdown

| Part | Details |
|---|---|
| Body | `TriggerShutdownCommandInput` |
| Query param | `refundPendingBets=true\|false` (overrides body field when present) |
| Response | `201 TriggerShutdownCommandOutput` |

**Body fields:**

| Field | Required | Description |
|---|---|---|
| `level` | Yes | `SYSTEM \| GAME \| MERCHANT \| GAME_MERCHANT` |
| `game_id` | GAME / GAME_MERCHANT only | UUID |
| `merchant_id` | MERCHANT / GAME_MERCHANT only | UUID |
| `reason` | Yes | Human-readable description |
| `refundPendingBets` | No | Whether to auto-refund pending bets (default `false`) |

`refundPendingBets` precedence: query param > body field. The query param is useful for one-off overrides without changing the request body.

**Response:**
```json
{
  "id": "uuid",
  "level": "SYSTEM",
  "reason": "Emergency maintenance",
  "pendingTransactions": {
    "found": 12,
    "refunded": 12,
    "completed": 0,
    "errors": []
  }
}
```
`pendingTransactions` is only included in the response when `refundPendingBets` is `true`.

---

### `PUT /shutdowns` — Lift shutdown

| Part | Details |
|---|---|
| Body | `{ level, gameId?, merchantId? }` |
| Response | `200 LiftShutdownCommandOutput` |

Finds the active shutdown at the given level/scope and marks it inactive.

---

### `GET /shutdowns/status` — Check shutdown status

| Query params | `gameId?`, `merchantId?` |
|---|---|
| Response | `{ isShutdown: boolean, ... }` |

Fast path: when both `gameId` and `merchantId` are provided the result comes from the in-memory cache. Otherwise queries the database.

---

### `GET /shutdowns` — List active shutdowns

Returns all currently active shutdown records.

---

### `GET /shutdowns/history` — Shutdown history

| Query params | `level?`, `gameId?`, `merchantId?`, `isActive?` |
|---|---|
| Response | Array of shutdown records |

---

### `GET /shutdowns/:shutdownId/report` — Audit report

Returns the full audit trail for a single shutdown:
- Shutdown entity details
- All `ShutdownAuditLogs` in chronological order
- All `ShutdownAffectedTransactions` (blocked or refunded)
- Summary: blocked/refunded counts and amounts, unique players/merchants affected

---

## Trigger → Lift Lifecycle

```
POST /shutdowns
  │
  ├─ findActive(level, gameId, merchantId) → 409 if already active
  ├─ shutdownRepository.create(...)
  ├─ auditService.logAction(TRIGGERED)
  ├─ [if refundPendingBets] transactionHandler.handlePendingTransactions(...)
  ├─ shutdown.initializeShutdown(eventDispatcher)
  │     └─ registers ShutdownInitEvent on entity
  └─ Command base class dispatches events after DB commit
        └─ EventType.SHUTDOWN_INITIALIZED → Kafka
              └─ ShutdownControllerKafka.handleShutdownInitialized()
                    └─ SetShutdownCacheCommand → ShutdownStateService (in-memory)

PUT /shutdowns
  │
  ├─ findActive(level, gameId, merchantId) → 404 if none
  ├─ shutdownRepository.lift(id)  →  is_active = false
  ├─ auditService.logAction(LIFTED)
  ├─ shutdown.liftShutdown(eventDispatcher)
  │     └─ registers ShutdownLiftedEvent on entity
  └─ Command base class dispatches events after DB commit
        └─ EventType.SHUTDOWN_LIFTED → Kafka
              └─ ShutdownControllerKafka.handleShutdownLifted()
                    └─ ClearShutdownCacheCommand → ShutdownStateService (in-memory)
```

---

## Pending Transaction Handling

`ShutdownTransactionHandlerService.handlePendingTransactions()` is called during trigger when `refundPendingBets = true`. It finds all open BET transactions (where `isRoundClosed = false`) within the shutdown scope.

### Scope query strategy

| Level | DB query | Additional filter |
|---|---|---|
| `SYSTEM` | All pending BETs | — |
| `GAME` | Pending BETs with `gameId` | — |
| `MERCHANT` | Sessions by `merchantId` → `listBySessionIds(sessionIds)` | DB-level |
| `GAME_MERCHANT` | Pending BETs with `gameId` → sessions by those sessionIds | In-memory filter to `merchantId` |

### Per-transaction processing

**When `refundPendingBets = false` (default):**
- Records the transaction as `BLOCKED` in `ShutdownAffectedTransactions`.
- No money movement occurs.

**When `refundPendingBets = true`:**
1. Creates a new `REFUND` transaction linked to the original via `betTransactionId`.
2. Records as `REFUNDED` in `ShutdownAffectedTransactions`.
3. Emits `EventType.TRANSACTION_REFUND_REQUEST` Kafka event so the wallet service processes the actual credit.

Errors per transaction are caught individually; a failure on one transaction does not abort the rest. The result includes an `errors` array with any failed transaction IDs.

---

## Audit Trail

Two Prisma tables are written during shutdown operations:

### `ShutdownAuditLogs`
One row per admin action on a shutdown.

| Column | Values |
|---|---|
| `action` | `TRIGGERED`, `LIFTED` |
| `details` | JSON with level, game_id, merchant_id, reason |
| `ip_address` | Optional; not yet populated |

### `ShutdownAffectedTransactions`
One row per pending transaction processed at trigger time.

| Column | Values |
|---|---|
| `action` | `BET` (blocked) or `PENDING` (refunded) |
| `status` | `BLOCKED` or `REFUNDED` |
| `details` | For refunds: `{ refundTxId, originalTxId }` |

---

## In-Memory Cache

`ShutdownStateService` (from `@wtfstudios/common`) holds the active shutdown set in memory. It is populated/cleared asynchronously via Kafka events (`SHUTDOWN_INITIALIZED` / `SHUTDOWN_LIFTED`) so that hot-path bet checks can skip the database.

The `GET /shutdowns/status` query uses the cache when both `gameId` and `merchantId` are provided.

---

## DI Tokens

| Token | Class |
|---|---|
| `ServiceToken.SHUTDOWN_STATE_SERVICE` | `ShutdownStateService` |
| `ServiceToken.SHUTDOWN_AUDIT_SERVICE` | `ShutdownAuditService` |
| `ServiceToken.SHUTDOWN_TRANSACTION_HANDLER` | `ShutdownTransactionHandlerService` |
| `CommandToken.TRIGGER_SHUTDOWN` | `TriggerShutdownCommand` |
| `CommandToken.LIFT_SHUTDOWN` | `LiftShutdownCommand` |
| `CommandToken.SET_SHUTDOWN_CACHE` | `SetShutdownCacheCommand` |
| `CommandToken.CLEAR_SHUTDOWN_CACHE` | `ClearShutdownCacheCommand` |
| `QueryToken.GET_SHUTDOWN_STATUS` | `GetShutdownStatusQuery` |
| `QueryToken.GET_ACTIVE_SHUTDOWNS` | `GetActiveShutdownsQuery` |
| `QueryToken.GET_SHUTDOWN_HISTORY` | `GetShutdownHistoryQuery` |
| `QueryToken.GET_SHUTDOWN_REPORT` | `GetShutdownReportQuery` |

`ShutdownStateService` is exported globally from `ShutdownModule` and injected into the game session / bet guard layers.
