import { Injectable } from '@nestjs/common';
import {
  HealthIndicatorResult,
  HealthIndicatorService,
} from '@nestjs/terminus';

import { DatabaseClient } from './db-client.js';

@Injectable()
export class DatabaseHealthIndicator {
  constructor(
    private readonly dbClient: DatabaseClient,
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  public async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this.healthIndicatorService.check(key);

    try {
      await this.dbClient.$queryRaw`SELECT 1`;

      return indicator.up();
    } catch (error) {
      console.log('DatabaseHealthIndicator error:', error);
      return indicator.down('db check failed');
    }
  }
}
