import { Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';

import { EventDispatcher } from './application/queue/event.dispatcher';
import { DIToken } from './di-tokens';
import { DatabaseClientModule } from './infrastructure/db-client/db-client.module';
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
