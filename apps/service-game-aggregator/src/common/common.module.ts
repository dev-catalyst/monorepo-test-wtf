import { ConsoleLogger, Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import {
  APP_FILTER,
  APP_INTERCEPTOR,
  ModuleRef,
  Reflector,
} from '@nestjs/core';
import { TerminusModule } from '@nestjs/terminus';
import { ClsModule } from 'nestjs-cls';

import { Request } from 'express';
import { randomUUID } from 'node:crypto';

import {
  AuthFailureTrackerService,
  GlobalExceptionFilter,
  LoggingInterceptor,
  MetricsInterceptor,
  MetricsModule,
  SecurityService,
} from '@wtfstudios/common';

import { AuditModule } from '../audit/audit.module';
import { AuditLogCreatedEvent } from '../audit/domain/events/audit-log-created.event';
import {
  AUDIT_EVENT_CLASS,
  AUDIT_SERVICE_NAME,
  AuditInterceptor,
} from '../audit/infrastructure/interceptors/audit.interceptor';
import { EventDispatcher } from './application/event/event.dispatcher';
import { DIToken, ServiceToken } from './di-tokens';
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
          return typeof requestId === 'string' ? requestId : randomUUID();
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
      path: 'metrics',
    }),
    AuditModule,
  ],
  controllers: [HealthController],
  providers: [
    SecurityService,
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
      provide: APP_INTERCEPTOR,
      useClass: MetricsInterceptor,
    },
    {
      provide: AUDIT_SERVICE_NAME,
      useValue: 'service-game-aggregator',
    },
    {
      provide: AUDIT_EVENT_CLASS,
      useValue: AuditLogCreatedEvent,
    },
    {
      provide: APP_INTERCEPTOR,
      useFactory: (...args: ConstructorParameters<typeof AuditInterceptor>) => {
        return new AuditInterceptor(...args);
      },
      inject: [
        Reflector,
        ModuleRef,
        ServiceToken.AUDIT_SERVICE,
        AUDIT_SERVICE_NAME,
        AUDIT_EVENT_CLASS,
      ],
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
  exports: [
    SecurityService,
    ServiceToken.AUTH_FAILURE_TRACKER,
    {
      provide: DIToken.EVENT_DISPATCHER,
      useClass: EventDispatcher,
    },
  ],
})
export class CommonModule {}
