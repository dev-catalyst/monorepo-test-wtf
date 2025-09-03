import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';

import { Queue } from 'bullmq';

import { IQueueService } from '../../application/queue/queue-service.interface';
import { DIToken } from '../../di-tokens';
import { Event } from '../../domain/event.interface';

@Injectable()
export class QueueService implements IQueueService {
  constructor(
    @InjectQueue(DIToken.EVENT_DISPATCHER)
    private readonly _eventDispatcher: Queue,
  ) {}

  add(event: Event<unknown>): void {
    this._eventDispatcher.add(event.eventType, event.payload, {
      removeOnComplete: true,
      jobId: event.eventId,
    });
  }

  schedule(event: Event<unknown>, delay: number): void {
    this._eventDispatcher.add(event.eventType, event.payload, {
      removeOnComplete: true,
      jobId: event.eventId,
      delay,
    });
  }
}
