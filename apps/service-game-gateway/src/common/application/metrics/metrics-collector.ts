import { Injectable, Logger, Scope } from '@nestjs/common';

// Use prom-client's global `register` directly: @willsoto/nestjs-prometheus
// does not export an `@InjectPrometheusRegistry()` decorator, and its
// PrometheusController serves the same global registry on /metrics.
import { Counter, Histogram, register } from 'prom-client';

import { IMetricsCollector, MetricRecord } from './metrics-collector.interface';

@Injectable({ scope: Scope.REQUEST })
export class MetricsCollector implements IMetricsCollector {
  private readonly _logger = new Logger(MetricsCollector.name);
  private _records: MetricRecord[] = [];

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
      const metric = register.getSingleMetric(rec.name);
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
