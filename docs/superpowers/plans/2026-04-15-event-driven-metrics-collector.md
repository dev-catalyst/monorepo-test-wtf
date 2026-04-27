# Event-Driven Metrics Collector Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace inline `@InjectMetric` + `counter.inc()` calls in `service-game-gateway` commands with a REQUEST-scoped `IMetricsCollector` that is flushed from the `Command` base class after transaction commit (and on error, before rethrow).

**Architecture:** Introduces `IMetricsCollector` mirroring the existing `IEventDispatcher` pattern: commands call `record(MetricRecord)` during execution; the base `Command.execute()` calls `flush()` after commit. On failure path, the command's own catch block records the failure metric and calls `flush()` before rethrowing. Metrics are resolved from the Prometheus registry by name at flush time — no `@InjectMetric` in commands.

**Tech Stack:** NestJS (REQUEST-scoped providers), `@willsoto/nestjs-prometheus`, `prom-client`, Jest.

**Reference spec:** `docs/superpowers/specs/2026-04-14-event-driven-metrics-collector-design.md`

---

## File Structure

**Created:**
- `apps/service-game-gateway/src/common/application/metrics/metrics-collector.interface.ts` — `IMetricsCollector` + `MetricRecord` types
- `apps/service-game-gateway/src/common/application/metrics/metrics-collector.ts` — `MetricsCollector` implementation
- `apps/service-game-gateway/src/common/application/metrics/metrics-collector.spec.ts` — unit tests

**Modified:**
- `apps/service-game-gateway/src/common/di-tokens.ts` — add `METRICS_COLLECTOR`
- `apps/service-game-gateway/src/common/application/command.interface.ts` — inject collector, flush after commit, clear on rollback
- `apps/service-game-gateway/src/common/common.module.ts` — register `MetricsCollector`, remove duplicated provider list from `exports`
- `apps/service-game-gateway/src/wallet/application/commands/play-bet.command.ts` — drop `@InjectMetric`, use `_metricsCollector.record()`; flush before rethrow on failure
- `apps/service-game-gateway/src/wallet/application/commands/play-bet.command.spec.ts` — update mocks
- `apps/service-game-gateway/src/wallet/application/commands/end-round.command.ts` — same refactor; fix `_roundCreatedAt` typing; validate `error_code` against `ApiErrorCode`
- `apps/service-game-gateway/src/wallet/application/commands/end-round.command.spec.ts` — update mocks

---

## Task 1: Add `METRICS_COLLECTOR` DI token

**Files:**
- Modify: `apps/service-game-gateway/src/common/di-tokens.ts`

- [ ] **Step 1: Add token**

Edit `apps/service-game-gateway/src/common/di-tokens.ts` to add `METRICS_COLLECTOR` to the `DIToken` enum:

```typescript
export enum DIToken {
  DB_CONTEXT = 'DB_CONTEXT',
  EVENT_DISPATCHER = 'EVENT_DISPATCHER',
  METRICS_COLLECTOR = 'METRICS_COLLECTOR',
  MESSAGE_QUEUE_CLIENT = 'MESSAGE_QUEUE_CLIENT',
  MESSAGE_QUEUE_SERVICE = 'MESSAGE_QUEUE_SERVICE',
  HTTP_SERVICE = 'HTTP_SERVICE',
}
```

- [ ] **Step 2: Verify compile**

Run: `npx nx build service-game-gateway`
Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-gateway/src/common/di-tokens.ts
git commit -m "feat(gateway): add METRICS_COLLECTOR DI token"
```

---

## Task 2: Create `IMetricsCollector` interface + `MetricRecord` type

**Files:**
- Create: `apps/service-game-gateway/src/common/application/metrics/metrics-collector.interface.ts`

- [ ] **Step 1: Write the interface file**

Create `apps/service-game-gateway/src/common/application/metrics/metrics-collector.interface.ts`:

```typescript
import { MetricName } from '../../di-tokens';

export type MetricRecord =
  | {
      type: 'counter';
      name: MetricName;
      labels: Record<string, string>;
      value?: number;
    }
  | {
      type: 'histogram';
      name: MetricName;
      labels: Record<string, string>;
      value: number;
    };

export interface IMetricsCollector {
  record(metric: MetricRecord): void;
  flush(): void;
  clear(): void;
}
```

Note: `clear()` is added so the `Command` base class can discard pending records on transactional retry without flushing them.

- [ ] **Step 2: Verify compile**

Run: `npx nx build service-game-gateway`
Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-gateway/src/common/application/metrics/metrics-collector.interface.ts
git commit -m "feat(gateway): add IMetricsCollector interface"
```

---

## Task 3: Write failing unit tests for `MetricsCollector`

**Files:**
- Create: `apps/service-game-gateway/src/common/application/metrics/metrics-collector.spec.ts`

- [ ] **Step 1: Write the failing tests**

Create `apps/service-game-gateway/src/common/application/metrics/metrics-collector.spec.ts`:

```typescript
import { Counter, Histogram, Registry } from 'prom-client';

import { MetricName } from '../../di-tokens';
import { MetricsCollector } from './metrics-collector';

describe('MetricsCollector', () => {
  let registry: Registry;
  let counter: Counter<string>;
  let histogram: Histogram<string>;
  let collector: MetricsCollector;

  beforeEach(() => {
    registry = new Registry();
    counter = new Counter({
      name: MetricName.BETS_TOTAL,
      help: 'test',
      labelNames: ['game_id', 'merchant_id'],
      registers: [registry],
    });
    histogram = new Histogram({
      name: MetricName.ROUND_DURATION_SECONDS,
      help: 'test',
      labelNames: ['game_id'],
      buckets: [0.5, 1, 2],
      registers: [registry],
    });
    collector = new MetricsCollector(registry);
  });

  it('does not touch metrics until flush() is called', async () => {
    collector.record({
      type: 'counter',
      name: MetricName.BETS_TOTAL,
      labels: { game_id: 'g1', merchant_id: 'm1' },
    });

    const before = await registry.getSingleMetricAsString(MetricName.BETS_TOTAL);
    expect(before).not.toMatch(/bets_total\{.*\} 1/);

    collector.flush();

    const after = await registry.getSingleMetricAsString(MetricName.BETS_TOTAL);
    expect(after).toMatch(/bets_total\{game_id="g1",merchant_id="m1"\} 1/);
  });

  it('increments counter by explicit value when provided', async () => {
    collector.record({
      type: 'counter',
      name: MetricName.BETS_TOTAL,
      labels: { game_id: 'g1', merchant_id: 'm1' },
      value: 5,
    });
    collector.flush();

    const out = await registry.getSingleMetricAsString(MetricName.BETS_TOTAL);
    expect(out).toMatch(/bets_total\{game_id="g1",merchant_id="m1"\} 5/);
  });

  it('observes histogram values on flush', async () => {
    collector.record({
      type: 'histogram',
      name: MetricName.ROUND_DURATION_SECONDS,
      labels: { game_id: 'g1' },
      value: 1.5,
    });
    collector.flush();

    const out = await registry.getSingleMetricAsString(
      MetricName.ROUND_DURATION_SECONDS,
    );
    expect(out).toContain('round_duration_seconds_count{game_id="g1"} 1');
  });

  it('is a no-op when the named metric is not registered', () => {
    collector.record({
      type: 'counter',
      name: 'missing_metric' as MetricName,
      labels: {},
    });

    expect(() => collector.flush()).not.toThrow();
  });

  it('drains records on flush so a second flush emits nothing', async () => {
    collector.record({
      type: 'counter',
      name: MetricName.BETS_TOTAL,
      labels: { game_id: 'g1', merchant_id: 'm1' },
    });
    collector.flush();
    collector.flush();

    const out = await registry.getSingleMetricAsString(MetricName.BETS_TOTAL);
    expect(out).toMatch(/bets_total\{game_id="g1",merchant_id="m1"\} 1/);
  });

  it('clear() discards pending records without emitting', async () => {
    collector.record({
      type: 'counter',
      name: MetricName.BETS_TOTAL,
      labels: { game_id: 'g1', merchant_id: 'm1' },
    });
    collector.clear();
    collector.flush();

    const out = await registry.getSingleMetricAsString(MetricName.BETS_TOTAL);
    expect(out).not.toMatch(/bets_total\{.*\} 1/);
  });
});
```

- [ ] **Step 2: Run tests and confirm they fail**

Run: `npx nx test service-game-gateway --testPathPattern=metrics-collector.spec`
Expected: FAIL — `MetricsCollector` does not exist yet.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-gateway/src/common/application/metrics/metrics-collector.spec.ts
git commit -m "test(gateway): add failing tests for MetricsCollector"
```

---

## Task 4: Implement `MetricsCollector`

**Files:**
- Create: `apps/service-game-gateway/src/common/application/metrics/metrics-collector.ts`

- [ ] **Step 1: Write minimal implementation**

Create `apps/service-game-gateway/src/common/application/metrics/metrics-collector.ts`:

```typescript
import { Injectable, Logger, Scope } from '@nestjs/common';

import { InjectPrometheusRegistry } from '@willsoto/nestjs-prometheus';
import { Counter, Histogram, Registry } from 'prom-client';

import {
  IMetricsCollector,
  MetricRecord,
} from './metrics-collector.interface';

@Injectable({ scope: Scope.REQUEST })
export class MetricsCollector implements IMetricsCollector {
  private readonly _logger = new Logger(MetricsCollector.name);
  private _records: MetricRecord[] = [];

  constructor(
    @InjectPrometheusRegistry() private readonly _registry: Registry,
  ) {}

  record(metric: MetricRecord): void {
    this._records.push(metric);
  }

  clear(): void {
    this._records = [];
  }

  flush(): void {
    const pending = this._records;
    this._records = [];

    pending.forEach((rec) => {
      const metric = this._registry.getSingleMetric(rec.name);
      if (!metric) {
        this._logger.warn(`Unknown metric name on flush: ${rec.name}`);
        return;
      }

      try {
        if (rec.type === 'counter') {
          (metric as Counter<string>).inc(rec.labels, rec.value ?? 1);
        } else {
          (metric as Histogram<string>).observe(rec.labels, rec.value);
        }
      } catch (err) {
        this._logger.warn(
          `Failed to emit metric ${rec.name}: ${(err as Error).message}`,
        );
      }
    });
  }
}
```

- [ ] **Step 2: Run tests and confirm they pass**

Run: `npx nx test service-game-gateway --testPathPattern=metrics-collector.spec`
Expected: all tests in Task 3 pass.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-gateway/src/common/application/metrics/metrics-collector.ts
git commit -m "feat(gateway): implement MetricsCollector"
```

---

## Task 5: Wire `MetricsCollector` into `CommonModule`

**Files:**
- Modify: `apps/service-game-gateway/src/common/common.module.ts`

- [ ] **Step 1: Register provider, remove duplicate exports**

Edit `apps/service-game-gateway/src/common/common.module.ts`:

1. Add imports near the other `common` imports:

```typescript
import { MetricsCollector } from './application/metrics/metrics-collector';
```

2. In `providers`, add immediately after the `EVENT_DISPATCHER` provider (keep all `makeCounterProvider` / `makeHistogramProvider` entries — they register metrics in the Prometheus registry):

```typescript
{
  provide: DIToken.METRICS_COLLECTOR,
  useClass: MetricsCollector,
},
```

3. Replace the entire `exports` array with the following (removes all `makeCounterProvider`/`makeHistogramProvider` duplicates, exposes `METRICS_COLLECTOR` instead):

```typescript
exports: [
  SecurityService,
  SessionCacheService,
  {
    provide: ServiceToken.SESSION_CONTEXT_SERVICE,
    useClass: SessionContext,
  },
  SessionHashInterceptor,
  ServiceToken.AUTH_FAILURE_TRACKER,
  {
    provide: DIToken.EVENT_DISPATCHER,
    useClass: EventDispatcher,
  },
  {
    provide: DIToken.METRICS_COLLECTOR,
    useClass: MetricsCollector,
  },
],
```

4. Remove the now-unused import of `makeCounterProvider`/`makeHistogramProvider` from `exports` (the providers list still needs them, so keep the import).

- [ ] **Step 2: Build**

Run: `npx nx build service-game-gateway`
Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-gateway/src/common/common.module.ts
git commit -m "feat(gateway): register MetricsCollector, dedupe metric exports"
```

---

## Task 6: Inject `MetricsCollector` into `Command` base class

**Files:**
- Modify: `apps/service-game-gateway/src/common/application/command.interface.ts`

- [ ] **Step 1: Add inject + flush on commit + clear on rollback**

Replace the contents of `apps/service-game-gateway/src/common/application/command.interface.ts` with:

```typescript
import { Inject, Logger } from '@nestjs/common';

import { SentryTraced } from '@sentry/nestjs';

import { type IEventDispatcher } from '@wtfstudios/common';

import { DIToken } from '../di-tokens';
import { type IDbContext } from './db-context.interface';
import { type IMetricsCollector } from './metrics/metrics-collector.interface';

const MAX_TRANSACTION_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 100;

function isRetryableTransactionError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === 'object' &&
    'code' in error &&
    (error as { code: string }).code === 'P2034'
  );
}

export abstract class Command<TInput = void, TOutput = void> {
  protected _input!: TInput;

  private readonly _commandLogger = new Logger('Command');

  @Inject(DIToken.EVENT_DISPATCHER)
  protected _eventDispatcher!: IEventDispatcher;

  @Inject(DIToken.DB_CONTEXT)
  protected _dbContext!: IDbContext;

  @Inject(DIToken.METRICS_COLLECTOR)
  protected _metricsCollector!: IMetricsCollector;

  @SentryTraced('Command.execute')
  async execute(input: TInput): Promise<TOutput> {
    this._input = input;

    for (let attempt = 0; attempt <= MAX_TRANSACTION_RETRIES; attempt++) {
      await this._dbContext.startTransaction();

      try {
        const result = await this.implementation();

        await this._dbContext.commitTransaction();

        this._eventDispatcher.dispatchEvents();
        this._metricsCollector.flush();

        return result;
      } catch (error) {
        await this._dbContext.rollbackTransaction();

        // Discard any metrics recorded inside the rolled-back implementation.
        // Failure metrics recorded by the subclass in its own catch block are
        // flushed there before rethrowing — they do not go through this path.
        this._metricsCollector.clear();

        if (
          isRetryableTransactionError(error) &&
          attempt < MAX_TRANSACTION_RETRIES
        ) {
          const delay = RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
          this._commandLogger.warn(
            `Transaction write conflict (P2034), retrying attempt ${attempt + 1}/${MAX_TRANSACTION_RETRIES} after ${delay}ms`,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          continue;
        }

        throw error;
      }
    }

    throw new Error('Transaction retry limit exceeded');
  }

  protected abstract implementation(): Promise<TOutput> | TOutput;
}
```

- [ ] **Step 2: Build**

Run: `npx nx build service-game-gateway`
Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-gateway/src/common/application/command.interface.ts
git commit -m "feat(gateway): flush metrics from Command base after commit"
```

---

## Task 7: Refactor `PlayBetCommand` to use `MetricsCollector`

**Files:**
- Modify: `apps/service-game-gateway/src/wallet/application/commands/play-bet.command.ts`

- [ ] **Step 1: Remove `@InjectMetric` params, replace inline increments with `record()`**

Apply these edits in `apps/service-game-gateway/src/wallet/application/commands/play-bet.command.ts`:

1. Remove imports: drop the `InjectMetric` import and the `Counter` import from `prom-client`. Remove `MetricName` from the `di-tokens` import (it will be re-added via the metrics call sites — keep it actually, since commands still reference `MetricName.*`). Keep `MetricName` import.

   Final import block:

```typescript
import { Inject, Injectable, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

import {
  AmountConverter,
  ApiErrorCode,
  BusinessLogicException,
  type IHttpService,
} from '@wtfstudios/common';
import { GameRoundStatus } from '@wtfstudios/game-client';

import { Command } from '../../../common/application/command.interface';
import { DIToken, MetricName, ServiceToken } from '../../../common/di-tokens';
import { type ISessionContext } from '../../../common/infrastructure/services/session-context.service';
import { GameRound } from '../../../game-round/domain/entities/game-round.entity';
import {
  BetRequest,
  BetResponse,
} from '../../domain/types/round-event.interface';
import { type IBalanceStateService } from '../services/balance-state-service.interface';
```

2. Replace the constructor with:

```typescript
constructor(
  @Inject(DIToken.HTTP_SERVICE)
  private readonly _httpService: IHttpService,
  private readonly _configService: ConfigService,
  @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
  private readonly _sessionContext: ISessionContext,
  @Inject(ServiceToken.BALANCE_STATE_SERVICE)
  private readonly _balanceCache: IBalanceStateService,
) {
  super();
}
```

3. In `execute()`, replace the `_roundsCreatedCounter.inc(...)` call (after `gameRoundRepository.create`) with:

```typescript
this._metricsCollector.record({
  type: 'counter',
  name: MetricName.ROUNDS_CREATED_TOTAL,
  labels: { game_id: gameId, merchant_id: merchantId },
});
```

   Note: `ROUNDS_CREATED_TOTAL` is recorded before `super.execute()` starts a transaction. The base class's rollback path calls `clear()`, which will drop this record if the transaction fails — that is intentional (only successful bets count as rounds created). On success it is flushed with the rest after commit.

4. In the `catch (error)` block of `execute()`, replace `this._betFailuresCounter.inc(...)` with record + flush before the orphan-round cleanup:

```typescript
} catch (error) {
  const errorCode =
    error instanceof BusinessLogicException
      ? ((error.getResponse() as any)?.error?.code ?? 'UNKNOWN')
      : 'UNKNOWN';
  this._metricsCollector.record({
    type: 'counter',
    name: MetricName.BET_FAILURES_TOTAL,
    labels: {
      game_id: gameId,
      merchant_id: merchantId,
      error_code: errorCode,
    },
  });
  this._metricsCollector.flush();

  // Cancel the orphaned round before propagating the error
  await this._dbContext.gameRoundRepository
    .update({
      gameRoundId: gameRound.gameRoundId,
      status: GameRoundStatus.CANCELED,
    })
    .catch(() => {
      // Best-effort cleanup — don't mask the original error
    });
  throw error;
}
```

5. In `implementation()`, replace the `_betsCounter.inc` and `_betAmountCounter.inc` calls with:

```typescript
this._metricsCollector.record({
  type: 'counter',
  name: MetricName.BETS_TOTAL,
  labels: { game_id: gameId, merchant_id: merchantId },
});
this._metricsCollector.record({
  type: 'counter',
  name: MetricName.BET_AMOUNT_TOTAL,
  labels: { game_id: gameId, merchant_id: merchantId, currency },
  value: this._input.amount,
});
```

- [ ] **Step 2: Build**

Run: `npx nx build service-game-gateway`
Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add apps/service-game-gateway/src/wallet/application/commands/play-bet.command.ts
git commit -m "refactor(gateway): PlayBetCommand uses MetricsCollector"
```

---

## Task 8: Update `PlayBetCommand` spec

**Files:**
- Modify: `apps/service-game-gateway/src/wallet/application/commands/play-bet.command.spec.ts`

- [ ] **Step 1: Inspect current test setup**

Run: `sed -n '1,60p' apps/service-game-gateway/src/wallet/application/commands/play-bet.command.spec.ts`
Goal: locate where `Counter` mocks or `@InjectMetric` wiring exist, and how the command under test is constructed.

- [ ] **Step 2: Replace metric mocks with a `MetricsCollector` mock**

Remove any `Counter`/`prom-client`/`@InjectMetric` imports and related mock constants. Add a collector mock and wire it into the command's construction / DI overrides.

```typescript
import type { IMetricsCollector } from '../../../common/application/metrics/metrics-collector.interface';

const metricsCollector: jest.Mocked<IMetricsCollector> = {
  record: jest.fn(),
  flush: jest.fn(),
  clear: jest.fn(),
};
```

- If the test constructs `PlayBetCommand` directly via `new PlayBetCommand(...)`, remove the 4 counter args. The base-class `_metricsCollector` is assigned via `Object.assign` or manual property set in the test's `beforeEach`:

```typescript
beforeEach(() => {
  // ...existing dep setup...
  command = new PlayBetCommand(
    httpService,
    configService,
    sessionContext,
    balanceCache,
  );
  (command as unknown as { _metricsCollector: IMetricsCollector })._metricsCollector =
    metricsCollector;
  (command as unknown as { _eventDispatcher: unknown })._eventDispatcher = eventDispatcher;
  (command as unknown as { _dbContext: unknown })._dbContext = dbContext;
});
```

- If the test uses `Test.createTestingModule(...)`, replace the metric providers with:

```typescript
{ provide: DIToken.METRICS_COLLECTOR, useValue: metricsCollector },
```

- [ ] **Step 3: Update assertions**

Replace every `expect(roundsCreatedCounter.inc).toHaveBeenCalledWith(...)` (and equivalents) with:

```typescript
expect(metricsCollector.record).toHaveBeenCalledWith({
  type: 'counter',
  name: MetricName.ROUNDS_CREATED_TOTAL,
  labels: { game_id: expect.any(String), merchant_id: expect.any(String) },
});
```

Add two new expectations capturing the semantics the spec calls out:

```typescript
it('flushes metrics via the base class after successful commit', async () => {
  await command.execute(validInput);
  expect(metricsCollector.flush).toHaveBeenCalledTimes(1);
});

it('flushes failure metrics before rethrowing on aggregator error', async () => {
  httpService.post.mockRejectedValueOnce(new Error('boom'));
  await expect(command.execute(validInput)).rejects.toThrow();
  expect(metricsCollector.record).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'counter',
      name: MetricName.BET_FAILURES_TOTAL,
    }),
  );
  expect(metricsCollector.flush).toHaveBeenCalled();
});
```

- [ ] **Step 4: Run tests**

Run: `npx nx test service-game-gateway --testPathPattern=play-bet.command.spec`
Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add apps/service-game-gateway/src/wallet/application/commands/play-bet.command.spec.ts
git commit -m "test(gateway): update PlayBetCommand tests for MetricsCollector"
```

---

## Task 9: Refactor `EndRoundCommand` to use `MetricsCollector`

**Files:**
- Modify: `apps/service-game-gateway/src/wallet/application/commands/end-round.command.ts`

- [ ] **Step 1: Imports + typing fix**

Apply to `apps/service-game-gateway/src/wallet/application/commands/end-round.command.ts`:

1. Replace import block — drop `InjectMetric` and `Counter`/`Histogram`:

```typescript
import { Inject, Injectable, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import {
  ApiErrorCode,
  BusinessLogicException,
  type IHttpService,
} from '@wtfstudios/common';
import { GameRoundStatus } from '@wtfstudios/game-client';

import { Command } from '../../../common/application/command.interface';
import { DIToken, MetricName, ServiceToken } from '../../../common/di-tokens';
import type { ISessionContext } from '../../../common/infrastructure/services/session-context.service';
import type { IMathModelService } from '../../../game-round/application/boundaries/math-model.interface';
import {
  WinRequest,
  WinResponse,
} from '../../domain/types/round-event.interface';
import { type IBalanceStateService } from '../services/balance-state-service.interface';
```

2. Change `_roundCreatedAt!: Date;` to `_roundCreatedAt: Date | null = null;`.

3. Replace the constructor with:

```typescript
constructor(
  @Inject(DIToken.HTTP_SERVICE)
  private readonly _httpService: IHttpService,
  private readonly _configService: ConfigService,
  @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
  private readonly _sessionContext: ISessionContext,
  @Inject(ServiceToken.BALANCE_STATE_SERVICE)
  private readonly _balanceCache: IBalanceStateService,
  @Inject(ServiceToken.MATH_MODEL)
  private readonly _mathModelService: IMathModelService,
) {
  super();
}
```

- [ ] **Step 2: Replace settlement-failure increment + validate `error_code`**

In `execute()` the existing catch looks up `errorCode` using `(error.getResponse() as any)?.error?.code`. Replace that block with a validated lookup and a `record()` + `flush()`:

```typescript
} catch (error) {
  const rawCode =
    error instanceof BusinessLogicException
      ? ((error.getResponse() as { error?: { code?: string } } | undefined)
          ?.error?.code ?? 'UNKNOWN')
      : 'UNKNOWN';
  const errorCode = (Object.values(ApiErrorCode) as string[]).includes(rawCode)
    ? rawCode
    : 'UNKNOWN';

  this._metricsCollector.record({
    type: 'counter',
    name: MetricName.SETTLEMENT_FAILURES_TOTAL,
    labels: {
      game_id: gameId,
      merchant_id: merchantId,
      error_code: errorCode,
    },
  });
  this._metricsCollector.flush();
  throw error;
}
```

- [ ] **Step 3: Replace in-implementation increments**

In `implementation()`, replace the trailing metric calls (`_roundsCompletedCounter.inc`, `_winAmountCounter.inc`, `_roundDurationHistogram.observe`) with:

```typescript
this._metricsCollector.record({
  type: 'counter',
  name: MetricName.ROUNDS_COMPLETED_TOTAL,
  labels: {
    game_id: gameId,
    merchant_id: merchantId,
    status: GameRoundStatus.COMPLETED,
  },
});
this._metricsCollector.record({
  type: 'counter',
  name: MetricName.WIN_AMOUNT_TOTAL,
  labels: { game_id: gameId, merchant_id: merchantId, currency },
  value: this._validatedWinAmount,
});
if (this._roundCreatedAt) {
  const durationSeconds =
    (Date.now() - this._roundCreatedAt.getTime()) / 1000;
  this._metricsCollector.record({
    type: 'histogram',
    name: MetricName.ROUND_DURATION_SECONDS,
    labels: { game_id: gameId },
    value: durationSeconds,
  });
}
```

- [ ] **Step 4: Build**

Run: `npx nx build service-game-gateway`
Expected: build succeeds.

- [ ] **Step 5: Commit**

```bash
git add apps/service-game-gateway/src/wallet/application/commands/end-round.command.ts
git commit -m "refactor(gateway): EndRoundCommand uses MetricsCollector"
```

---

## Task 10: Update `EndRoundCommand` spec

**Files:**
- Modify: `apps/service-game-gateway/src/wallet/application/commands/end-round.command.spec.ts`

- [ ] **Step 1: Replace metric mocks with a `MetricsCollector` mock**

Mirror Task 8 Step 2 — remove `Counter`/`Histogram` mocks and inject:

```typescript
import type { IMetricsCollector } from '../../../common/application/metrics/metrics-collector.interface';

const metricsCollector: jest.Mocked<IMetricsCollector> = {
  record: jest.fn(),
  flush: jest.fn(),
  clear: jest.fn(),
};
```

Remove the 4 counter/histogram args from `new EndRoundCommand(...)` and assign `_metricsCollector` / `_eventDispatcher` / `_dbContext` the same way Task 8 showed.

- [ ] **Step 2: Update assertions**

Replace existing counter/histogram expectations with `metricsCollector.record` assertions for `ROUNDS_COMPLETED_TOTAL`, `WIN_AMOUNT_TOTAL`, and `ROUND_DURATION_SECONDS`, e.g.:

```typescript
expect(metricsCollector.record).toHaveBeenCalledWith({
  type: 'counter',
  name: MetricName.ROUNDS_COMPLETED_TOTAL,
  labels: expect.objectContaining({
    status: GameRoundStatus.COMPLETED,
  }),
});
```

Add flush-path tests:

```typescript
it('flushes metrics after successful commit', async () => {
  await command.execute(validInput);
  expect(metricsCollector.flush).toHaveBeenCalledTimes(1);
});

it('records SETTLEMENT_FAILURES_TOTAL with UNKNOWN when the error code is not in ApiErrorCode', async () => {
  // arrange: aggregator throws BusinessLogicException whose inner code is not
  // an ApiErrorCode value.
  // assert: recorded error_code === 'UNKNOWN' and flush() was called.
  await expect(command.execute(validInput)).rejects.toThrow();
  expect(metricsCollector.record).toHaveBeenCalledWith(
    expect.objectContaining({
      name: MetricName.SETTLEMENT_FAILURES_TOTAL,
      labels: expect.objectContaining({ error_code: 'UNKNOWN' }),
    }),
  );
  expect(metricsCollector.flush).toHaveBeenCalled();
});
```

- [ ] **Step 3: Run tests**

Run: `npx nx test service-game-gateway --testPathPattern=end-round.command.spec`
Expected: all tests pass.

- [ ] **Step 4: Commit**

```bash
git add apps/service-game-gateway/src/wallet/application/commands/end-round.command.spec.ts
git commit -m "test(gateway): update EndRoundCommand tests for MetricsCollector"
```

---

## Task 11: Full build + test sweep

- [ ] **Step 1: Build the gateway**

Run: `npx nx build service-game-gateway`
Expected: clean build.

- [ ] **Step 2: Run all gateway unit tests**

Run: `npx nx test service-game-gateway`
Expected: all tests pass.

- [ ] **Step 3: Run gateway e2e (if present)**

Run: `npx nx test service-game-gateway-e2e`
Expected: pass, or — if the project does not exist — skip and note it.

- [ ] **Step 4: Lint**

Run: `npx nx lint service-game-gateway`
Expected: clean.

- [ ] **Step 5: Final commit (only if anything was tweaked during sweep)**

```bash
git status
# if clean, skip; otherwise:
git add -A
git commit -m "chore(gateway): post-refactor build/lint fixes"
```

---

## Self-Review Notes

- **Spec coverage:** interface (Task 2), implementation (Tasks 3–4), base-class flush after commit (Task 6), failure-path flush before rethrow (Tasks 7, 9), module wiring + deduped exports (Task 5), `_roundCreatedAt` typing fix (Task 9), `error_code` validated against `ApiErrorCode` (Task 9), command + spec updates for both commands (Tasks 7–10).
- **Decisions beyond the spec:** added `clear()` to the collector so the base class can discard pending records on rollback without double-counting on retry; this is necessary because Prisma write conflicts (P2034) trigger a retry in the base class, and implementation-recorded metrics from the rolled-back attempt must not emit. The spec's intent ("metrics only flush on successful commit") is preserved.
