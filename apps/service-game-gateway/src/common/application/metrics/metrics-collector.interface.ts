import { MetricToken } from '../../di-tokens';

export type MetricRecord =
  | {
      type: 'counter';
      name: MetricToken;
      labels: Record<string, string>;
      value?: number;
    }
  | {
      type: 'histogram';
      name: MetricToken;
      labels: Record<string, string>;
      value: number;
    };

export interface IMetricsCollector {
  record(metric: MetricRecord): void;
  flush(): void;
  clear(): void;
}
