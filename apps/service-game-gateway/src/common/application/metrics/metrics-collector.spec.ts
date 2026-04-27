import { Counter, Histogram, register } from 'prom-client';

import { MetricToken } from '../../di-tokens';
import { MetricsCollector } from './metrics-collector';

describe('MetricsCollector', () => {
  let collector: MetricsCollector;

  beforeEach(() => {
    register.clear();
    new Counter({
      name: MetricToken.BETS_TOTAL,
      help: 'test',
      labelNames: ['game_id', 'merchant_id'],
    });
    new Histogram({
      name: MetricToken.ROUND_DURATION_SECONDS,
      help: 'test',
      labelNames: ['game_id'],
      buckets: [0.5, 1, 2],
    });
    collector = new MetricsCollector();
  });

  afterEach(() => {
    register.clear();
  });

  it('does not touch metrics until flush() is called', async () => {
    collector.record({
      type: 'counter',
      name: MetricToken.BETS_TOTAL,
      labels: { game_id: 'g1', merchant_id: 'm1' },
    });

    const before = await register.getSingleMetricAsString(
      MetricToken.BETS_TOTAL,
    );
    expect(before).not.toMatch(/bets_total\{.*\} 1/);

    collector.flush();

    const after = await register.getSingleMetricAsString(
      MetricToken.BETS_TOTAL,
    );
    expect(after).toMatch(/bets_total\{game_id="g1",merchant_id="m1"\} 1/);
  });

  it('increments counter by explicit value when provided', async () => {
    collector.record({
      type: 'counter',
      name: MetricToken.BETS_TOTAL,
      labels: { game_id: 'g1', merchant_id: 'm1' },
      value: 5,
    });
    collector.flush();

    const out = await register.getSingleMetricAsString(MetricToken.BETS_TOTAL);
    expect(out).toMatch(/bets_total\{game_id="g1",merchant_id="m1"\} 5/);
  });

  it('observes histogram values on flush', async () => {
    collector.record({
      type: 'histogram',
      name: MetricToken.ROUND_DURATION_SECONDS,
      labels: { game_id: 'g1' },
      value: 1.5,
    });
    collector.flush();

    const out = await register.getSingleMetricAsString(
      MetricToken.ROUND_DURATION_SECONDS,
    );
    expect(out).toContain('round_duration_seconds_count{game_id="g1"} 1');
  });

  it('is a no-op when the named metric is not registered', () => {
    collector.record({
      type: 'counter',
      name: 'missing_metric' as MetricToken,
      labels: {},
    });

    expect(() => collector.flush()).not.toThrow();
  });

  it('drains records on flush so a second flush emits nothing', async () => {
    collector.record({
      type: 'counter',
      name: MetricToken.BETS_TOTAL,
      labels: { game_id: 'g1', merchant_id: 'm1' },
    });
    collector.flush();
    collector.flush();

    const out = await register.getSingleMetricAsString(MetricToken.BETS_TOTAL);
    expect(out).toMatch(/bets_total\{game_id="g1",merchant_id="m1"\} 1/);
  });

  it('clear() discards pending records without emitting', async () => {
    collector.record({
      type: 'counter',
      name: MetricToken.BETS_TOTAL,
      labels: { game_id: 'g1', merchant_id: 'm1' },
    });
    collector.clear();
    collector.flush();

    const out = await register.getSingleMetricAsString(MetricToken.BETS_TOTAL);
    expect(out).not.toMatch(/bets_total\{.*\} 1/);
  });
});
