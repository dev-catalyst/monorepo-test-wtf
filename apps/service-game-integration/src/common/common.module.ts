import { Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';

import { GlobalExceptionFilter } from '@wtfstudios/common';

import { EventDispatcher } from './application/event/event.dispatcher';
import { DIToken } from './di-tokens';
import { DatabaseClientModule } from './infrastructure/db-client/db-client.module';
import { MessageQueueModule } from './infrastructure/message-queue/message-queue.module';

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
    MessageQueueModule,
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
