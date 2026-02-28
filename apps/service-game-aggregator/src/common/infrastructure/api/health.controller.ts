import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  HealthCheck,
  HealthCheckResult,
  HealthCheckService,
  HealthIndicatorResult,
  MemoryHealthIndicator,
  PrismaHealthIndicator,
} from '@nestjs/terminus';

import { DatabaseClient } from '../db-client/db-client';

@Controller()
export class HealthController {
  constructor(
    private readonly _configService: ConfigService,
    private readonly _databaseClient: DatabaseClient,
    private readonly _health: HealthCheckService,
    private readonly _memory: MemoryHealthIndicator,
    private readonly _prismaHealthIndicator: PrismaHealthIndicator,
  ) {}

  @Get('health')
  @HealthCheck()
  check(): Promise<HealthCheckResult> {
    return this._health.check([
      (): HealthIndicatorResult => ({
        app: {
          status: 'up',
          info: {
            apiVersion: this._configService.get('app.package.version'),
          },
        },
      }),
      () => this._memory.checkHeap('memory_heap', 1024 * 1024 * 1024),
      () => this._memory.checkRSS('memory_rss', 1024 * 1024 * 1024),
      async (): Promise<HealthIndicatorResult> =>
        await this._prismaHealthIndicator.pingCheck(
          'prisma',
          this._databaseClient,
          {
            timeout: 3000,
          },
        ),
    ]);
  }
}
