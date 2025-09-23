import { ConfigService } from '@nestjs/config';
import { KafkaOptions } from '@nestjs/microservices/interfaces';

import { Partitioners } from 'kafkajs';
import os from 'os';

function getKafkaBrokers(config: ConfigService): string[] {
  const brokers = config.get<string>('KAFKA_BROKERS');

  console.log('KAFKA_BROKERS:', brokers);

  if (brokers && brokers.length > 0) {
    return brokers.split(',');
  }

  return [''];
}

export function getKafkaConfig(config: ConfigService): KafkaOptions['options'] {
  const hostName = os.hostname().split('-').pop();

  return {
    producer: {
      createPartitioner: Partitioners.DefaultPartitioner,
    },
    client: {
      brokers: getKafkaBrokers(config),
      clientId: config.get<string>('KAFKA_GROUP_ID') + '-' + hostName,
      requestTimeout: config.get<number>('KAFKA_REQUEST_TIMEOUT') || 30000,
    },
    consumer: {
      groupId: <string>config.get<string>('KAFKA_GROUP_ID'),
      sessionTimeout: config.get<number>('KAFKA_SESSION_TIMEOUT') || 30000,
      heartbeatInterval: config.get<number>('KAFKA_HEARTBEAT_INTERVAL') || 3000,
      rebalanceTimeout: config.get<number>('KAFKA_REBALANCE_TIMEOUT') || 60000,
      retry: {
        retries: config.get<number>('KAFKA_MAX_RETRIES') || 5,
        maxRetryTime: config.get<number>('KAFKA_MAX_RETRY_TIME') || 30000,
      },
    },
  };
}
