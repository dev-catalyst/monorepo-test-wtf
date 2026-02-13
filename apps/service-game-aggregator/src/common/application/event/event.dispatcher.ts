import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import { Event, IEventDispatcher } from '@wtfstudios/common';

import { DIToken } from '../../di-tokens';
import { type IMessageQueue } from '../message-queue.interface';

@Injectable({ scope: Scope.REQUEST })
export class EventDispatcher implements IEventDispatcher {
  private readonly _logger = new Logger(EventDispatcher.name);
  private readonly _events: Event<string, unknown>[];

  constructor(
    @Inject(DIToken.MESSAGE_QUEUE_SERVICE)
    private readonly _messageQueueService: IMessageQueue,
  ) {
    this._events = [];
  }

  register(event: Event<string, unknown>) {
    this._logger.log(`EVENT_DISPATCHER:${event.eventType}; Registered`);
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
