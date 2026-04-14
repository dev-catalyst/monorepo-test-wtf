import { Controller, Logger, UseFilters } from '@nestjs/common';
import { EventPattern } from '@nestjs/microservices';

import {
  KafkaExceptionFilter,
  MessageQueuePayload,
  ShutdownLevel,
} from '@wtfstudios/common';

import { EventType } from '../../domain/event.interface';

interface ShutdownEventPayload {
  shutdownId: string;
  level: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  reason: string;
}

@Controller()
@UseFilters(KafkaExceptionFilter)
export class ShutdownControllerKafka {
  private readonly logger = new Logger(ShutdownControllerKafka.name);

  @EventPattern(EventType.SHUTDOWN_INITIALIZED)
  handleShutdownInitialized(
    @MessageQueuePayload() payload: ShutdownEventPayload,
  ): void {
    this.logger.warn(
      `Shutdown initialized: level=${payload.level}, reason=${payload.reason}`,
    );
  }

  @EventPattern(EventType.SHUTDOWN_LIFTED)
  handleShutdownLifted(
    @MessageQueuePayload() payload: ShutdownEventPayload,
  ): void {
    this.logger.log(
      `Shutdown lifted: level=${payload.level}, reason=${payload.reason}`,
    );
  }
}
