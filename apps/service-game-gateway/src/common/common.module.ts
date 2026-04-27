import { ConsoleLogger, Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { TerminusModule } from '@nestjs/terminus';
import { ClsModule } from 'nestjs-cls';

import { Request } from 'express';
import { randomUUID } from 'node:crypto';

import {
  AuthFailureTrackerService,
  GlobalExceptionFilter,
  LoggingInterceptor,
  SecurityService,
} from '@wtfstudios/common';

import { SessionCacheService } from '../application/services/session-cache.service';
import { EventDispatcher } from './application/event/event.dispatcher';
import { DIToken, ServiceToken } from './di-tokens';
import { HealthController } from './infrastructure/api/health.controller';
import { DatabaseClientModule } from './infrastructure/db-client/db-client.module';
import { SessionHashInterceptor } from './infrastructure/interceptors/session-hash.interceptor';
import { SessionEventsControllerKafka } from './infrastructure/kafka/session-events.controller.kafka';
import { MessageQueueModule } from './infrastructure/message-queue/message-queue.module';
import { GatewayMetricsModule } from './infrastructure/metrics/gateway-metrics.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { SessionContext } from './infrastructure/services/session-context.service';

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
          return typeof requestId === 'string' ? requestId : randomUUID();
        },
      },
    }),
    TerminusModule.forRoot({
      logger: ConsoleLogger,
    }),
    DatabaseClientModule,
    MessageQueueModule,
    RedisModule,
    GatewayMetricsModule,
  ],
  controllers: [HealthController, SessionEventsControllerKafka],
  providers: [
    SecurityService,
    SessionCacheService,
    {
      provide: ServiceToken.SESSION_CONTEXT_SERVICE,
      useClass: SessionContext,
    },
    SessionHashInterceptor,
    {
      provide: ServiceToken.AUTH_FAILURE_TRACKER,
      useClass: AuthFailureTrackerService,
    },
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
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
  exports: [
    SecurityService,
    SessionCacheService,
    {
      provide: ServiceToken.SESSION_CONTEXT_SERVICE,
      useClass: SessionContext,
    },
    SessionHashInterceptor,
    ServiceToken.AUTH_FAILURE_TRACKER,
    {
      provide: DIToken.EVENT_DISPATCHER,
      useClass: EventDispatcher,
    },
  ],
})
export class CommonModule {}
