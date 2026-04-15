# LiveLeagueSettle BullMQ Refactor — Design

**Date:** 2026-04-15
**Scope:** `apps/service-league-management`
**Goal:** Replace the per-pod `@Cron`-based `LiveLeagueSettleCronService` with a BullMQ repeatable job so a single worker processes each tick across all pods.

## Problem

`LiveLeagueSettleCronService` triggers on every service replica:

- `@Cron(CronExpression.EVERY_MINUTE)` fires on every pod.
- `onModuleInit` also calls `fetchAndSettleResults()` on every pod at startup.
- The local `isRunning` guard is per-process — useless across replicas.

With N pods, each tick runs N times: duplicate legacy-API calls, redundant DB work, and race conditions masked only by per-round "already settled" error swallowing.

## Solution

Use BullMQ (already present in the project for the raffle flow) on a **dedicated** queue `DIToken.LEAGUE_SETTLE_DISPATCHER`. A repeatable job schedules one occurrence per minute; a `WorkerHost` processor runs the settle logic. BullMQ provides at-least-once delivery per occurrence; the settle command is idempotent (already-settled errors are swallowed), so an occasional duplicate delivery is safe.

A dedicated queue (rather than reusing `JOB_DISPATCHER`) is required for correctness: BullMQ workers **compete** for jobs on a queue, so placing two processors on the same queue and early-returning on mismatched `job.name` would acknowledge jobs intended for the other processor without running them. Separate queues isolate the two workflows.

Redis connection is already provided by `BullModule.forRootAsync` in `app.module.ts` (uses `RGS_REDIS_URL`). No new infra.

## Architecture

```
          ┌──────────────────────────────┐
          │ LiveLeagueSettleScheduler    │
          │ (OnApplicationBootstrap,     │  upsertJobScheduler (idempotent)
          │  runs on every pod)          │ ─────────────────────────────┐
          └──────────────────────────────┘                              │
                                                                        ▼
                                            ┌──────────────────────────────────┐
                                            │ Redis / BullMQ LEAGUE_SETTLE_DISPATCHER    │
                                            │ repeatable schedule: every 60s   │
                                            └──────────────────────────────────┘
                                                                        │
                                      one job per tick, claimed once ◄──┘
                                                                        │
                                                                        ▼
                                            ┌──────────────────────────────────┐
                                            │ LiveLeagueSettleProcessor        │
                                            │ @Processor(LEAGUE_SETTLE_DISPATCHER)       │
                                            │ name === SETTLE_PENDING_ROUNDS   │
                                            └──────────────────────────────────┘
                                                                        │
                                          resolve via ModuleRef         ▼
                                            ┌──────────────────────────────────┐
                                            │ GetPendingLeagueRoundsQuery      │
                                            │ LiveLeagueSettleGameCommand      │
                                            │ IBettingGateway.getRaceResult    │
                                            └──────────────────────────────────┘
```

## Components

### 1. `LiveLeagueSettleProcessor`

`apps/service-league-management/src/live-league-round/infrastructure/queue/live-league-settle.processor.ts`

- `@Processor(DIToken.LEAGUE_SETTLE_DISPATCHER)` extending `WorkerHost`.
- Exports `SETTLE_PENDING_ROUNDS_JOB = 'settle-pending-league-rounds'`.
- `process(job)` early-returns when `job.name !== SETTLE_PENDING_ROUNDS_JOB` (same pattern as `RaffleProcessor` — required because `RaffleProcessor` also binds to this queue).
- Constructor injects `IBettingGateway` (via `DIToken.BETTING_GATEWAY`) and `ModuleRef`.
- Body mirrors existing `fetchAndSettleResults`:
  - Resolve `QueryToken.GET_PENDING_LEAGUE_ROUNDS` and `CommandToken.LEAGUE_ROUND_SETTLE_GAME` via `ModuleRef.resolve` (REQUEST-scoped).
  - Group pending rounds by `raceId`.
  - For each race: call `_bettingGateway.getRaceResult(raceId)`; if null, log warn and continue.
  - For each round: call settle command; catch per-round errors — swallow messages containing `"already"`, log others, track `hadErrors`.
- After the loop: if `hadErrors`, throw `new Error('One or more rounds failed to settle')` so BullMQ retries the job.

### 2. `LiveLeagueSettleScheduler`

`apps/service-league-management/src/live-league-round/infrastructure/queue/live-league-settle.scheduler.ts`

- `@Injectable` implementing `OnApplicationBootstrap`.
- Injects `Queue` via `@InjectQueue(DIToken.LEAGUE_SETTLE_DISPATCHER)`.
- On bootstrap:

  ```ts
  await this._queue.upsertJobScheduler(
    'live-league-settle-scheduler',
    { every: 60_000 },
    {
      name: SETTLE_PENDING_ROUNDS_JOB,
      opts: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2000 },
        removeOnComplete: true,
        removeOnFail: 100,
      },
    },
  );
  ```

- `upsertJobScheduler` is idempotent — safe to run on every replica.

### 3. Module wiring

`apps/service-league-management/src/live-league-round/live-league-round.module.ts`

- Add `BullModule.registerQueue({ name: DIToken.LEAGUE_SETTLE_DISPATCHER })` to `imports`.
- Remove `ScheduleModule.forRoot()` from `imports` (no other `@Cron` uses it in this module).
- Remove `LiveLeagueSettleCronService` provider.
- Add `LiveLeagueSettleProcessor` and `LiveLeagueSettleScheduler` providers.

### 4. Deletion

Delete `apps/service-league-management/src/live-league-round/application/cron/live-league-settle.cron.ts` (and the empty `application/cron/` directory if nothing remains).

## Data flow per tick

1. BullMQ's scheduler (Redis-side, driven by `upsertJobScheduler` metadata) enqueues one job every 60s with name `settle-pending-league-rounds`.
2. Exactly one worker (across all `service-league-management` pods) claims the job.
3. Processor resolves REQUEST-scoped query + command via `ModuleRef`.
4. Fetches pending rounds, groups by race, calls `IBettingGateway.getRaceResult` once per race, settles each round via command.
5. On clean completion, BullMQ marks the job completed (removed via `removeOnComplete`). On thrown error, BullMQ retries per `attempts`/`backoff`; final failure retained in failed-jobs list (cap 100).

## Error handling

| Condition | Behavior |
| --- | --- |
| No pending rounds | Debug log, return normally |
| `getRaceResult` returns `null`/empty | Warn log for that race, continue others |
| Per-round settle error containing `"already"` | Silent skip (already-settled race condition) |
| Per-round settle error (other) | Log error, mark tick as failed |
| Tick had at least one non-"already" error | Processor throws → BullMQ retries (up to 3 attempts, 2s exponential base) |
| All attempts exhausted | Job retained as failed; next 60s tick is independent and will retry the still-pending rounds |

## Coexistence with `RaffleProcessor`

Each processor binds a distinct queue: `RaffleProcessor` stays on `JOB_DISPATCHER`; `LiveLeagueSettleProcessor` binds the new `LEAGUE_SETTLE_DISPATCHER`. There is no worker competition between the two — they operate on independent streams. The processor still validates `job.name` defensively and throws on an unexpected name (indicates a bug/misconfiguration on that queue).

## Testing & verification

- `npx nx build service-league-management`
- `npx nx test service-league-management`
- No new unit tests: processor logic is a direct port of existing cron behavior; scheduler is a thin bootstrap wrapper.

## Out of scope

- Dedicated queue for settle jobs (rejected in favor of reuse).
- Changing the 60s cadence.
- Immediate-at-bootstrap run (dropped; first tick fires ~60s after boot).
- Refactoring `RaffleProcessor` or other unrelated queue consumers.