import { Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';

import { EventDispatcher } from './application/queue/event.dispatcher';
import { DIToken } from './di-tokens';
import { DatabaseClientModule } from './infrastructure/db-client/db-client.module';
import { GlobalExceptionFilter } from './infrastructure/filters/global-exception.filter';
import { QueueModule } from './infrastructure/queue/queue.module';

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
    DatabaseClientModule,
    QueueModule,
  ],
  providers: [
    {
      provide: DIToken.EVENT_DISPATCHER,
      useClass: EventDispatcher,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
  exports: [
    NestConfigModule,
    {
      provide: DIToken.EVENT_DISPATCHER,
      useClass: EventDispatcher,
    },
  ],
})
export class CommonModule {}
