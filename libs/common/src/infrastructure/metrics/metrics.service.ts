import { Injectable } from '@nestjs/common';

import { InjectMetric } from '@willsoto/nestjs-prometheus';
import { Histogram } from 'prom-client';

/**
 * Service for managing Prometheus metrics
 */
@Injectable()
export class MetricsService {
  constructor(
    @InjectMetric('http_request_duration_seconds')
    public readonly httpRequestDuration: Histogram<string>,
  ) {}

  /**
   * Record HTTP request duration
   */
  recordHttpRequest(
    method: string,
    path: string,
    statusCode: number,
    duration: number,
  ): void {
    this.httpRequestDuration.observe(
      {
        method,
        path,
        status: statusCode.toString(),
      },
      duration,
    );
  }
}
