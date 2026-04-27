import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';

import {
  makeCounterProvider,
  makeHistogramProvider,
} from '@willsoto/nestjs-prometheus';

import { MetricsInterceptor, MetricsModule } from '@wtfstudios/common';

import { MetricsCollector } from '../../application/metrics/metrics-collector';
import { DIToken, MetricToken } from '../../di-tokens';

const metricProviders = [
  makeCounterProvider({
    name: MetricToken.SESSION_CACHE_HITS,
    help: 'Total number of session cache hits',
  }),
  makeCounterProvider({
    name: MetricToken.SESSION_CACHE_MISSES,
    help: 'Total number of session cache misses',
  }),
  makeCounterProvider({
    name: MetricToken.ROUNDS_CREATED_TOTAL,
    help: 'Total number of game rounds created',
    labelNames: ['game_id', 'merchant_id'],
  }),
  makeCounterProvider({
    name: MetricToken.ROUNDS_COMPLETED_TOTAL,
    help: 'Total number of game rounds completed',
    labelNames: ['game_id', 'merchant_id', 'status'],
  }),
  makeCounterProvider({
    name: MetricToken.BETS_TOTAL,
    help: 'Total number of successful bets placed',
    labelNames: ['game_id', 'merchant_id'],
  }),
  makeCounterProvider({
    name: MetricToken.BET_AMOUNT_TOTAL,
    help: 'Total bet amount (sum of all bets)',
    labelNames: ['game_id', 'merchant_id', 'currency'],
  }),
  makeCounterProvider({
    name: MetricToken.WIN_AMOUNT_TOTAL,
    help: 'Total win amount paid out',
    labelNames: ['game_id', 'merchant_id', 'currency'],
  }),
  makeCounterProvider({
    name: MetricToken.BET_FAILURES_TOTAL,
    help: 'Total number of failed bet attempts',
    labelNames: ['game_id', 'merchant_id', 'error_code'],
  }),
  makeCounterProvider({
    name: MetricToken.SETTLEMENT_FAILURES_TOTAL,
    help: 'Total number of failed round settlements',
    labelNames: ['game_id', 'merchant_id', 'error_code'],
  }),
  makeHistogramProvider({
    name: MetricToken.ROUND_DURATION_SECONDS,
    help: 'Duration of game rounds from creation to completion in seconds',
    labelNames: ['game_id'],
    buckets: [0.5, 1, 2, 5, 10, 30, 60, 120, 300],
  }),
];

@Global()
@Module({
  imports: [
    MetricsModule.forRoot({
      prefix: 'game_gateway_',
      appName: 'service-game-gateway',
      path: '/metrics',
    }),
  ],
  providers: [
    ...metricProviders,
    {
      provide: DIToken.METRICS_COLLECTOR,
      useClass: MetricsCollector,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
  ],
  exports: [...metricProviders, DIToken.METRICS_COLLECTOR],
})
export class GatewayMetricsModule {}
