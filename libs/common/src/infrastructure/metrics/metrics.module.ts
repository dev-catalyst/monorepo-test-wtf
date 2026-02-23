import { DynamicModule, Module } from '@nestjs/common';

import {
  PrometheusModule,
  makeHistogramProvider,
} from '@willsoto/nestjs-prometheus';

import { MetricsInterceptor } from './metrics.interceptor';
import { MetricsService } from './metrics.service';

export interface MetricsModuleOptions {
  /**
   * Prefix for all metrics (e.g., 'game_aggregator_')
   * Default: 'app_'
   */
  prefix?: string;
  /**
   * Application name for default labels
   * Default: 'app'
   */
  appName?: string;
  /**
   * Path to expose metrics endpoint
   * Default: '/metrics'
   */
  path?: string;
}

@Module({})
export class MetricsModule {
  static forRoot(options: MetricsModuleOptions = {}): DynamicModule {
    const { prefix = 'app_', appName = 'app', path = '/metrics' } = options;

    return {
      module: MetricsModule,
      imports: [
        PrometheusModule.register({
          global: true,
          defaultMetrics: {
            enabled: true,
            config: {
              prefix,
            },
          },
          path,
          defaultLabels: {
            app: appName,
          },
        }),
      ],
      providers: [
        makeHistogramProvider({
          name: 'http_request_duration_seconds',
          help: 'Duration of HTTP requests in seconds',
          labelNames: ['method', 'path', 'status'],
          buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10],
        }),
        MetricsService,
        MetricsInterceptor,
      ],
      exports: [MetricsService, MetricsInterceptor],
    };
  }
}
