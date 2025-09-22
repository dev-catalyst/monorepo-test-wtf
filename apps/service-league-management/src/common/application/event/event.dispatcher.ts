import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import { DIToken } from '../../di-tokens';
import { IEventDispatcher } from '../../domain/event-dispatcher.interface';
import { Event } from '../../domain/event.interface';
import { type IMessageQueue } from '../message-queue.interface';

@Injectable({ scope: Scope.REQUEST })
export class EventDispatcher implements IEventDispatcher {
  private readonly _logger = new Logger(EventDispatcher.name);
  private readonly _events: Event<unknown>[];

  constructor(
    @Inject(DIToken.MESSAGE_QUEUE_SERVICE)
    private readonly _messageQueueService: IMessageQueue,
  ) {
    this._events = [];
  }

  register(event: Event<unknown>) {
    this._logger.debug(`Event Registered: ${event.eventType}`);
    this._events.push(event);
  }

  dispatchEvents() {
    this._events.forEach((event) => {
      setImmediate(async () => {
        try {
          this._messageQueueService.emit(event);
        } catch (e) {
          this._logger.warn(e);
        }
      });
    });
  }
}
