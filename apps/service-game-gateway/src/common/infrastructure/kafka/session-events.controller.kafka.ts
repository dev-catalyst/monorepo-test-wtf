import { Controller, Logger, UseFilters } from '@nestjs/common';
import { EventPattern } from '@nestjs/microservices';

import { KafkaExceptionFilter, MessageQueuePayload } from '@wtfstudios/common';

import { SessionCacheService } from '../../../application/services/session-cache.service';
import { EventType } from '../../domain/event.interface';

interface SessionEventPayload {
  id: string;
}

@Controller()
@UseFilters(KafkaExceptionFilter)
export class SessionEventsControllerKafka {
  private readonly _logger = new Logger(SessionEventsControllerKafka.name);

  constructor(private readonly _sessionCacheService: SessionCacheService) {}

  @EventPattern(EventType.GAME_SESSION_INVALIDATED)
  async handleSessionInvalidated(
    @MessageQueuePayload() payload: SessionEventPayload,
  ): Promise<void> {
    this._logger.log(`Session invalidated: ${payload.id}`);
    await this._sessionCacheService.invalidateBySessionId(payload.id);
  }

  @EventPattern(EventType.GAME_SESSION_EXPIRED)
  async handleSessionExpired(
    @MessageQueuePayload() payload: SessionEventPayload,
  ): Promise<void> {
    this._logger.log(`Session expired: ${payload.id}`);
    await this._sessionCacheService.invalidateBySessionId(payload.id);
  }
}
