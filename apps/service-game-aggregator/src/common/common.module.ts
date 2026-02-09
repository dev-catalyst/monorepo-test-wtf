import { ConsoleLogger, Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { TerminusModule } from '@nestjs/terminus';
import { ClsModule } from 'nestjs-cls';

import { Request } from 'express';
import { randomUUID } from 'node:crypto';

import {
  GlobalExceptionFilter,
  LoggingInterceptor,
  MetricsInterceptor,
  MetricsModule,
  SecurityService,
} from '@wtfstudios/common';

import { EventDispatcher } from './application/event/event.dispatcher';
import { DIToken } from './di-tokens';
import { HealthController } from './infrastructure/api/health.controller';
import { DatabaseClientModule } from './infrastructure/db-client/db-client.module';
import { JobQueueModule } from './infrastructure/job-queue/job-queue.module';
import { MessageQueueModule } from './infrastructure/message-queue/message-queue.module';
import { RedisModule } from './infrastructure/redis/redis.module';

@Global()
@Module({
  imports: [
    NestConfigModule.forRoot({
      isGlobal: true,
      load: [
        () => ({
          app: {
            cors: {
              origin: true,
            },
          },
        }),
      ],
    }),
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        generateId: true,
        idGenerator: (req: Request): string => {
          const requestId = req.headers['x-request-id'];
          const merchantId = req.headers['x-merchant-id'];
          if (typeof merchantId === 'string') {
            return typeof requestId === 'string' ? requestId : merchantId;
          } else {
            return typeof requestId === 'string' ? requestId : randomUUID();
          }
        },
      },
    }),
    TerminusModule.forRoot({
      logger: ConsoleLogger,
    }),
    DatabaseClientModule,
    JobQueueModule,
    MessageQueueModule,
    RedisModule,
    MetricsModule.forRoot({
      prefix: 'game_aggregator_',
      appName: 'service-game-aggregator',
      path: '/metrics',
    }),
  ],
  controllers: [HealthController],
  providers: [
    SecurityService,
    {
      provide: DIToken.EVENT_DISPATCHER,
      useClass: EventDispatcher,
    },
    {
      provide: APP_INTERCEPTOR,
      useFactory: (securityService: SecurityService) => {
        return new LoggingInterceptor(securityService);
      },
      inject: [SecurityService],
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
  exports: [
    SecurityService,
    {
      provide: DIToken.EVENT_DISPATCHER,
      useClass: EventDispatcher,
    },
  ],
})
export class CommonModule {}
