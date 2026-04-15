# LiveLeagueSettle BullMQ Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the per-pod `@Cron`-based `LiveLeagueSettleCronService` with a BullMQ repeatable job on the existing `JOB_DISPATCHER` queue so a single worker across replicas processes each minute tick.

**Architecture:** Reuse `DIToken.JOB_DISPATCHER` (already wired via `BullModule.forRootAsync` in `app.module.ts`). Introduce a `WorkerHost` processor (mirrors `RaffleProcessor` pattern with name-based early-return) and a small `OnApplicationBootstrap` scheduler that calls `queue.upsertJobScheduler` (idempotent across pods) to emit one job every 60s.

**Tech Stack:** NestJS (`@nestjs/bullmq`), BullMQ, Redis (`RGS_REDIS_URL`), Nx, Jest.

**Spec:** `docs/superpowers/specs/2026-04-15-live-league-settle-bullmq-design.md`

---

## File Structure

**Create:**
- `apps/service-league-management/src/live-league-round/infrastructure/queue/live-league-settle.processor.ts` — BullMQ worker; owns the settle-tick logic (ported from the deleted cron).
- `apps/service-league-management/src/live-league-round/infrastructure/queue/live-league-settle.scheduler.ts` — Bootstrap-time `upsertJobScheduler` call.

**Modify:**
- `apps/service-league-management/src/live-league-round/live-league-round.module.ts` — swap providers and imports.

**Delete:**
- `apps/service-league-management/src/live-league-round/application/cron/live-league-settle.cron.ts`
- Empty `apps/service-league-management/src/live-league-round/application/cron/` directory (if nothing remains).

No new tests are added — the processor logic is a direct port of existing cron behavior, there is no prior test coverage for it, and the scheduler is a thin bootstrap wrapper. Build + existing unit tests are the verification gate.

---

### Task 1: Create the settle processor

**Files:**
- Create: `apps/service-league-management/src/live-league-round/infrastructure/queue/live-league-settle.processor.ts`

- [ ] **Step 1: Create the processor file**

```ts
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';

import { Job } from 'bullmq';

import { CommandToken, DIToken, QueryToken } from '../../../common/di-tokens';
import type { IBettingGateway } from '../../application/boundaries/betting-gateway.interface';

export const SETTLE_PENDING_ROUNDS_JOB = 'settle-pending-league-rounds';

interface PendingRound {
  merchantId: string;
  gameId: string;
  sessionId: string;
  playerId: string;
  roundId: string;
  raceId: string;
  betId: string;
}

@Processor(DIToken.JOB_DISPATCHER)
export class LiveLeagueSettleProcessor extends WorkerHost {
  private readonly _logger = new Logger(LiveLeagueSettleProcessor.name);

  constructor(
    @Inject(DIToken.BETTING_GATEWAY)
    private readonly _bettingGateway: IBettingGateway,
    private readonly _moduleRef: ModuleRef,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    if (job.name !== SETTLE_PENDING_ROUNDS_JOB) {
      return;
    }

    const getPendingLeagueRoundsQuery = await this._moduleRef.resolve(
      QueryToken.GET_PENDING_LEAGUE_ROUNDS,
    );
    const settleGameCommand = await this._moduleRef.resolve(
      CommandToken.LEAGUE_ROUND_SETTLE_GAME,
    );

    const pendingRounds = await getPendingLeagueRoundsQuery.execute(null);

    if (!pendingRounds?.length) {
      this._logger.debug('No pending rounds found.');
      return;
    }

    const raceGroups = new Map<string, PendingRound[]>();
    for (const round of pendingRounds) {
      if (!round.raceId) continue;
      let raceRounds = raceGroups.get(round.raceId);
      if (!raceRounds) {
        raceRounds = [];
        raceGroups.set(round.raceId, raceRounds);
      }
      raceRounds.push(round);
    }

    this._logger.debug(`Found ${raceGroups.size} races to process.`);

    let hadErrors = false;

    for (const [raceId, rounds] of raceGroups.entries()) {
      const winnersList = await this._bettingGateway.getRaceResult(raceId);

      if (!winnersList) {
        this._logger.warn(`⚠️ No result yet for raceId=${raceId}`);
        continue;
      }

      const winnerMap = new Map(winnersList.map((w) => [w.betId, w]));

      this._logger.debug(
        `✅ Race ${raceId} resolved with winners=${JSON.stringify(winnerMap)}`,
        winnerMap,
      );

      for (const r of rounds) {
        try {
          const res = winnerMap.get(r.betId);

          await settleGameCommand.execute({
            merchantId: r.merchantId,
            gameId: r.gameId,
            sessionId: r.sessionId,
            playerId: r.playerId,
            roundId: r.roundId,
            amount: res ? Number(res.totalPayout) / 1e6 : 0,
          });

          this._logger.debug(`💰 Settled round ${r.roundId}`);
        } catch (err) {
          const msg = (err as Error).message || '';
          if (!msg.toLowerCase().includes('already')) {
            this._logger.error(`❌ Error settling round ${r.roundId}: ${msg}`);
            hadErrors = true;
          }
        }
      }
    }

    if (hadErrors) {
      throw new Error('One or more rounds failed to settle');
    }
  }
}
```

- [ ] **Step 2: Verify the file compiles (no lint errors on its own)**

Run: `npx nx build service-league-management`
Expected: Build fails later because the old cron still references `QueryToken`/`CommandToken` etc. — but this new file itself must not be the source of errors. If the output reports errors in `live-league-settle.processor.ts`, fix them before continuing.

- [ ] **Step 3: Commit**

```bash
git add apps/service-league-management/src/live-league-round/infrastructure/queue/live-league-settle.processor.ts
git commit -m "feat(league): add LiveLeagueSettleProcessor for BullMQ settle job"
```

---

### Task 2: Create the settle scheduler

**Files:**
- Create: `apps/service-league-management/src/live-league-round/infrastructure/queue/live-league-settle.scheduler.ts`

- [ ] **Step 1: Create the scheduler file**

```ts
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

import { Queue } from 'bullmq';

import { DIToken } from '../../../common/di-tokens';
import { SETTLE_PENDING_ROUNDS_JOB } from './live-league-settle.processor';

const SCHEDULER_ID = 'live-league-settle-scheduler';

@Injectable()
export class LiveLeagueSettleScheduler implements OnApplicationBootstrap {
  private readonly _logger = new Logger(LiveLeagueSettleScheduler.name);

  constructor(
    @InjectQueue(DIToken.JOB_DISPATCHER)
    private readonly _queue: Queue,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this._queue.upsertJobScheduler(
      SCHEDULER_ID,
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

    this._logger.log(
      `JOB_DISPATCHER; Registered scheduler → ${SCHEDULER_ID} (every 60s)`,
    );
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add apps/service-league-management/src/live-league-round/infrastructure/queue/live-league-settle.scheduler.ts
git commit -m "feat(league): add LiveLeagueSettleScheduler (60s repeatable)"
```

---

### Task 3: Wire new providers and drop the cron in `live-league-round.module.ts`

**Files:**
- Modify: `apps/service-league-management/src/live-league-round/live-league-round.module.ts`

- [ ] **Step 1: Replace the module file contents**

Full file contents after the edit:

```ts
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';

import { AggregatorAPIService } from '@wtfstudios/common';

import { CommandToken, DIToken, QueryToken } from '../common/di-tokens';
import { RaffleModule } from '../raffle/raffle.module';
import { LiveLeaguePlaceBetCommand } from './application/commands/live-league-place-bet.command';
import { LiveLeagueSettleGameCommand } from './application/commands/live-league-settle-game.command';
import { GetLegacyUserQuery } from './application/queries/get-legacy-user.query';
import { GetPendingLeagueRoundsQuery } from './application/queries/get-pending-league-rounds.query';
import { LiveLeagueRoundController } from './infrastructure/api/live-league-round.controller';
import { LegacyBettingGateway } from './infrastructure/gateways/legacy-betting.gateway';
import { LiveLeagueSettleProcessor } from './infrastructure/queue/live-league-settle.processor';
import { LiveLeagueSettleScheduler } from './infrastructure/queue/live-league-settle.scheduler';

@Module({
  imports: [
    BullModule.registerQueue({
      name: DIToken.JOB_DISPATCHER,
    }),
    RaffleModule,
  ],
  controllers: [LiveLeagueRoundController],
  providers: [
    LiveLeagueSettleProcessor,
    LiveLeagueSettleScheduler,
    {
      provide: DIToken.AGGREGATOR_SERVICE,
      useClass: AggregatorAPIService,
    },
    {
      provide: DIToken.BETTING_GATEWAY,
      useClass: LegacyBettingGateway,
    },
    {
      provide: QueryToken.GET_LEGACY_USER,
      useClass: GetLegacyUserQuery,
    },
    {
      provide: CommandToken.LEAGUE_ROUND_PLACE_BET,
      useClass: LiveLeaguePlaceBetCommand,
    },
    {
      provide: CommandToken.LEAGUE_ROUND_SETTLE_GAME,
      useClass: LiveLeagueSettleGameCommand,
    },
    {
      provide: QueryToken.GET_PENDING_LEAGUE_ROUNDS,
      useClass: GetPendingLeagueRoundsQuery,
    },
  ],
  exports: [],
})
export class LiveLeagueRoundModule {}
```

Changes vs. current file:
- Dropped `import { ScheduleModule } from '@nestjs/schedule';`
- Added `import { BullModule } from '@nestjs/bullmq';`
- Dropped `import { LiveLeagueSettleCronService } from './application/cron/live-league-settle.cron';`
- Added imports for `LiveLeagueSettleProcessor` and `LiveLeagueSettleScheduler`
- Replaced `ScheduleModule.forRoot()` with `BullModule.registerQueue({ name: DIToken.JOB_DISPATCHER })` in `imports`
- Replaced `LiveLeagueSettleCronService` provider with `LiveLeagueSettleProcessor` and `LiveLeagueSettleScheduler`

- [ ] **Step 2: Commit**

```bash
git add apps/service-league-management/src/live-league-round/live-league-round.module.ts
git commit -m "refactor(league): wire BullMQ settle processor and scheduler into module"
```

---

### Task 4: Delete the obsolete cron service

**Files:**
- Delete: `apps/service-league-management/src/live-league-round/application/cron/live-league-settle.cron.ts`
- Delete (if empty after file removal): `apps/service-league-management/src/live-league-round/application/cron/`

- [ ] **Step 1: Remove the cron file**

Run:
```bash
git rm apps/service-league-management/src/live-league-round/application/cron/live-league-settle.cron.ts
```

- [ ] **Step 2: Remove the empty `cron` directory (if empty)**

Run:
```bash
rmdir apps/service-league-management/src/live-league-round/application/cron 2>/dev/null || true
```

Expected: directory removed if nothing else lives there. If the command reports "Directory not empty", leave it.

- [ ] **Step 3: Confirm nothing else imports the removed file**

Run:
```bash
grep -rn "live-league-settle.cron" apps/service-league-management/src || echo "no references"
grep -rn "LiveLeagueSettleCronService" apps/service-league-management/src || echo "no references"
```

Expected: both commands print `no references`. If any reference remains, remove it.

- [ ] **Step 4: Commit**

```bash
git add -A apps/service-league-management/src/live-league-round/application/
git commit -m "chore(league): remove @Cron-based LiveLeagueSettleCronService"
```

---

### Task 5: Verify build and tests

- [ ] **Step 1: Build the service**

Run: `npx nx build service-league-management`
Expected: build succeeds with no errors.

- [ ] **Step 2: Run the unit tests**

Run: `npx nx test service-league-management`
Expected: all existing tests pass. No new tests were added, so the suite size should match pre-refactor.

- [ ] **Step 3: Verify no stray `ScheduleModule` or cron imports remain in this module**

Run:
```bash
grep -rn "@nestjs/schedule" apps/service-league-management/src/live-league-round || echo "clean"
grep -rn "@Cron" apps/service-league-management/src/live-league-round || echo "clean"
```

Expected: both commands print `clean`.

- [ ] **Step 4: Smoke check for BullMQ wiring**

Run:
```bash
grep -n "JOB_DISPATCHER" apps/service-league-management/src/live-league-round/live-league-round.module.ts
grep -n "LiveLeagueSettleProcessor\|LiveLeagueSettleScheduler" apps/service-league-management/src/live-league-round/live-league-round.module.ts
```

Expected: both greps produce the matching lines inserted in Task 3.

- [ ] **Step 5: Final commit (only if any follow-up fixes were needed)**

If Steps 1–4 produced zero changes, skip this step. Otherwise:

```bash
git add -A
git commit -m "fix(league): address verification feedback for settle BullMQ refactor"
```

---

## Operational notes (post-merge)

- Redis key space: a new job scheduler key (`live-league-settle-scheduler`) is created on first bootstrap. It persists in Redis even if the service is scaled down; `upsertJobScheduler` keeps it in sync on redeploy.
- If the service is ever renamed or the feature removed, call `queue.removeJobScheduler('live-league-settle-scheduler')` once to clean up Redis state. (Out of scope for this plan.)
- The `RaffleProcessor` and `LiveLeagueSettleProcessor` both bind `@Processor(JOB_DISPATCHER)`. Each receives every job and early-returns on mismatched `job.name`. No action required — this matches the existing raffle design.

---

## Plan complete

Plan complete and saved to `docs/superpowers/plans/2026-04-15-live-league-settle-bullmq.md`. Two execution options:

1. **Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration.
2. **Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints.

Which approach?
