import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { SecurityService } from '@wtfstudios/common';

import { DIToken } from '../../di-tokens';
import { JobQueueBullMQService } from './job-queue-bullmq.service';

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
      name: DIToken.JOB_DISPATCHER,
    }),
  ],
  providers: [
    {
      provide: DIToken.JOB_QUEUE_SERVICE,
      useClass: JobQueueBullMQService,
    },
    SecurityService,
  ],
  exports: [
    {
      provide: DIToken.JOB_QUEUE_SERVICE,
      useClass: JobQueueBullMQService,
    },
  ],
})
export class JobQueueModule {}
