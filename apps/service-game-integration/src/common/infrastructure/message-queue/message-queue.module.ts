import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';

import { Partitioners } from 'kafkajs';
import os from 'os';

import { DIToken } from '../../di-tokens';
import { SecurityService } from '../services/security.service';
import { MessageQueueKafkaService } from './message-queue-kafka.service';

const hostName = os.hostname().split('-').pop();

@Global()
@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: DIToken.MESSAGE_QUEUE_CLIENT,
        useFactory: (configService: ConfigService) => ({
          isGlobal: true,
          transport: Transport.KAFKA,
          options: {
            producer: {
              createPartitioner: Partitioners.DefaultPartitioner,
            },
            client: {
              brokers: configService.get<string>('KAFKA_BROKERS').split(','),
              clientId:
                configService.get<string>('KAFKA_GROUP_ID') + '-' + hostName,
              requestTimeout:
                configService.get<number>('KAFKA_REQUEST_TIMEOUT') || 30000,
            },
            consumer: {
              groupId: configService.get<string>('KAFKA_GROUP_ID'),
              sessionTimeout:
                configService.get<number>('KAFKA_SESSION_TIMEOUT') || 30000,
              heartbeatInterval:
                configService.get<number>('KAFKA_HEARTBEAT_INTERVAL') || 3000,
              rebalanceTimeout:
                configService.get<number>('KAFKA_REBALANCE_TIMEOUT') || 60000,
              retry: {
                retries: configService.get<number>('KAFKA_MAX_RETRIES') || 5,
                maxRetryTime:
                  configService.get<number>('KAFKA_MAX_RETRY_TIME') || 30000,
              },
            },
          },
        }),
        inject: [ConfigService],
      },
    ]),
    // BullModule.forRootAsync({
    //   useFactory: (configService: ConfigService) => ({
    //     isGlobal: true,
    //     connection: {
    //       url: configService.get<string>('RGS_REDIS_URL'),
    //     },
    //   }),
    //   inject: [ConfigService],
    // }),
    // BullModule.registerQueue({
    //   name: DIToken.EVENT_DISPATCHER,
    // }),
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
