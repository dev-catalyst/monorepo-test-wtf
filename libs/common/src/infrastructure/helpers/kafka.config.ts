import { ConfigService } from '@nestjs/config';
import { KafkaOptions, Transport } from '@nestjs/microservices';

import { Partitioners } from 'kafkajs';
import os from 'os';

function getKafkaBrokers(config: ConfigService): string[] {
  const brokers = config.get<string>('KAFKA_BROKERS');

  if (brokers && brokers.length > 0) {
    return brokers.split(',');
  }

  return [''];
}

export function getKafkaConfig(config: ConfigService): KafkaOptions {
  const hostName = os.hostname().split('-').pop();

  return {
    transport: Transport.KAFKA,
    options: {
      producer: {
        createPartitioner: Partitioners.DefaultPartitioner,
      },
      client: {
        brokers: getKafkaBrokers(config),
        clientId: config.get<string>('KAFKA_GROUP_ID') + '-' + hostName,
        requestTimeout: config.get<number>('KAFKA_REQUEST_TIMEOUT') || 30000,
      },
      consumer: {
        groupId: config.get<string>('KAFKA_GROUP_ID') || 'default-group',
        sessionTimeout: config.get<number>('KAFKA_SESSION_TIMEOUT') || 30000,
        heartbeatInterval:
          config.get<number>('KAFKA_HEARTBEAT_INTERVAL') || 3000,
        rebalanceTimeout:
          config.get<number>('KAFKA_REBALANCE_TIMEOUT') || 60000,
        retry: {
          retries: config.get<number>('KAFKA_MAX_RETRIES') || 5,
          maxRetryTime: config.get<number>('KAFKA_MAX_RETRY_TIME') || 30000,
        },
      },
    },
  };
}
