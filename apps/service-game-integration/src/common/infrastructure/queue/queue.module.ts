import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { DIToken } from '../../di-tokens';
import { QueueService } from './queue.service';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        isGlobal: true,
        connection: {
          url: configService.get<string>('RGS_REDIS_URL'),
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue({
      name: DIToken.EVENT_DISPATCHER,
    }),
  ],
  providers: [
    {
      provide: DIToken.QUEUE_SERVICE,
      useClass: QueueService,
    },
  ],
  exports: [
    {
      provide: DIToken.QUEUE_SERVICE,
      useClass: QueueService,
    },
  ],
})
export class QueueModule {}
