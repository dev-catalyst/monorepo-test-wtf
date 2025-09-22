import { Injectable } from '@nestjs/common';
import {
  HealthIndicatorResult,
  HealthIndicatorService,
} from '@nestjs/terminus';

import { DatabaseClient } from './db-client.js';

@Injectable()
export class DatabaseHealthIndicator {
  constructor(
    private readonly _dbClient: DatabaseClient,
    private readonly _healthIndicatorService: HealthIndicatorService,
  ) {}

  public async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const indicator = this._healthIndicatorService.check(key);

    try {
      await this._dbClient.$queryRaw`SELECT 1`;

      return indicator.up();
    } catch (error) {
      console.log('DatabaseHealthIndicator error:', error);
      return indicator.down('db check failed');
    }
  }
}
