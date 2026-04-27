# Event-Driven Metrics Collector Design

## Problem

The current metrics implementation in `service-game-gateway` embeds Prometheus counter/histogram calls directly inside command logic. Each command injects multiple `@InjectMetric` dependencies and calls `counter.inc()` / `histogram.observe()` inline, mixing observability with business logic. This creates:

- Bloated constructors (4+ metric injections per command)
- 80+ lines of duplicated `makeCounterProvider`/`makeHistogramProvider` in both `providers` and `exports` of `CommonModule`
- Tight coupling between commands and Prometheus internals

## Solution

Introduce an `IMetricsCollector` — a REQUEST-scoped service that mirrors the existing `IEventDispatcher` pattern. Commands register metric records during execution; the `Command` base class flushes them after transaction commit.

## Design

### IMetricsCollector Interface

```typescript
// apps/service-game-gateway/src/common/application/metrics-collector.interface.ts

type MetricRecord =
  | { type: 'counter'; name: MetricName; labels: Record<string, string>; value?: number }
  | { type: 'histogram'; name: MetricName; labels: Record<string, string>; value: number };

interface IMetricsCollector {
  record(metric: MetricRecord): void;
  flush(): void;
}
```

### MetricsCollector Implementation

```typescript
// apps/service-game-gateway/src/common/application/metrics-collector.ts

@Injectable({ scope: Scope.REQUEST })
class MetricsCollector implements IMetricsCollector {
  private readonly _records: MetricRecord[] = [];

  constructor(
    @Inject(PROMETHEUS_REGISTRY) private readonly _registry: Registry,
  ) {}

  record(metric: MetricRecord): void {
    this._records.push(metric);
  }

  flush(): void {
    this._records.forEach((record) => {
      const metric = this._registry.getSingleMetric(record.name);
      if (!metric) return;

      if (record.type === 'counter') {
        (metric as Counter).inc(record.labels, record.value ?? 1);
      } else {
        (metric as Histogram).observe(record.labels, record.value);
      }
    });
  }
}
```

Key details:
- REQUEST-scoped, same as `EventDispatcher`
- Uses `registry.getSingleMetric()` to resolve metrics by name at flush time
- Commands no longer need `@InjectMetric` — they use inherited `_metricsCollector`

### Command Base Class Integration

```typescript
// apps/service-game-gateway/src/common/application/command.interface.ts

export abstract class Command<TInput = void, TOutput = void> {
  @Inject(DIToken.EVENT_DISPATCHER)
  protected _eventDispatcher!: IEventDispatcher;

  @Inject(DIToken.DB_CONTEXT)
  protected _dbContext!: IDbContext;

  @Inject(DIToken.METRICS_COLLECTOR)
  protected _metricsCollector!: IMetricsCollector;

  async execute(input: TInput): Promise<TOutput> {
    // ... transaction + retry logic ...
    const result = await this.implementation();
    await this._dbContext.commitTransaction();

    this._eventDispatcher.dispatchEvents();
    this._metricsCollector.flush();   // flush metrics after commit

    return result;
  }
}
```

Metrics only flush on successful commit (not on rollback).

### Failure Metrics

Failure metrics are recorded in the `execute()` catch block. Since `flush()` only runs on successful commit, the catch block must call `this._metricsCollector.flush()` before re-throwing:

```typescript
catch (error) {
  this._metricsCollector.record({ type: 'counter', name: MetricName.SETTLEMENT_FAILURES_TOTAL, ... });
  this._metricsCollector.flush();  // flush immediately for error path
  throw error;
}
```

### Command Refactoring

Commands lose all `@InjectMetric` constructor params. Inline `counter.inc()` / `histogram.observe()` calls become `this._metricsCollector.record()` calls.

Example in `EndRoundCommand.implementation()`:

```typescript
this._metricsCollector.record({
  type: 'counter',
  name: MetricName.ROUNDS_COMPLETED_TOTAL,
  labels: { game_id: gameId, merchant_id: merchantId, status: GameRoundStatus.COMPLETED },
});
this._metricsCollector.record({
  type: 'counter',
  name: MetricName.WIN_AMOUNT_TOTAL,
  labels: { game_id: gameId, merchant_id: merchantId, currency },
  value: this._validatedWinAmount,
});
this._metricsCollector.record({
  type: 'histogram',
  name: MetricName.ROUND_DURATION_SECONDS,
  labels: { game_id: gameId },
  value: durationSeconds,
});
```

Same pattern for `PlayBetCommand` — removes 4 `@InjectMetric` params, replaces with `record()` calls.

### DI & Module Wiring

**di-tokens.ts** — add `METRICS_COLLECTOR` to `DIToken` enum:

```typescript
export enum DIToken {
  DB_CONTEXT = 'DB_CONTEXT',
  EVENT_DISPATCHER = 'EVENT_DISPATCHER',
  METRICS_COLLECTOR = 'METRICS_COLLECTOR',
  // ...
}
```

**common.module.ts**:
- Add `MetricsCollector` provider with `DIToken.METRICS_COLLECTOR`
- Keep all `makeCounterProvider`/`makeHistogramProvider` in `providers` (registers metrics in Prometheus registry)
- Remove duplicated metric providers from `exports` (commands no longer inject metrics directly)
- Export `DIToken.METRICS_COLLECTOR` instead

### Also Addressed (from code review)

- `_roundCreatedAt` typed as `Date | null = null` instead of `Date` with `!` assertion
- `error_code` label validated against `ApiErrorCode` enum before use
- `_roundCreatedAt` still stored on the command to compute duration, but typed correctly as `Date | null = null`

## Files Changed

| File | Change |
|------|--------|
| `common/application/metrics-collector.interface.ts` | New — `IMetricsCollector` interface + `MetricRecord` type |
| `common/application/metrics-collector.ts` | New — `MetricsCollector` implementation |
| `common/application/command.interface.ts` | Add `_metricsCollector` inject + `flush()` after commit |
| `common/di-tokens.ts` | Add `METRICS_COLLECTOR` to `DIToken` |
| `common/common.module.ts` | Add `MetricsCollector` provider, clean up exports |
| `wallet/commands/end-round.command.ts` | Remove `@InjectMetric` params, use `_metricsCollector.record()` |
| `wallet/commands/end-round.command.spec.ts` | Update tests for new pattern |
| `wallet/commands/play-bet.command.ts` | Remove `@InjectMetric` params, use `_metricsCollector.record()` |
| `wallet/commands/play-bet.command.spec.ts` | Update tests for new pattern |