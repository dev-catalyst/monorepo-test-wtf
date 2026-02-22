import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule } from '@nestjs/microservices';

import { SecurityService, getKafkaConfig } from '@wtfstudios/common';

import { DIToken } from '../../di-tokens';
import { MessageQueueKafkaService } from './message-queue-kafka.service';

@Global()
@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: DIToken.MESSAGE_QUEUE_CLIENT,
        useFactory: (configService: ConfigService) => ({
          isGlobal: true,
          ...getKafkaConfig(configService),
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  providers: [
    {
      provide: DIToken.MESSAGE_QUEUE_SERVICE,
      useClass: MessageQueueKafkaService,
    },
    SecurityService,
  ],
  exports: [
    {
      provide: DIToken.MESSAGE_QUEUE_SERVICE,
      useClass: MessageQueueKafkaService,
    },
  ],
})
export class MessageQueueModule {}
