import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import { DIToken } from '../../di-tokens';
import { IEventDispatcher } from '../../domain/event-dispatcher.interface';
import { Event } from '../../domain/event.interface';
import { type IQueueService } from './queue-service.interface';

@Injectable({ scope: Scope.REQUEST })
export class EventDispatcher implements IEventDispatcher {
  private readonly _logger = new Logger(EventDispatcher.name);
  private readonly _events: Event<unknown>[];

  constructor(
    @Inject(DIToken.QUEUE_SERVICE)
    private readonly _queueService: IQueueService,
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
          this._queueService.add(event);
          this._logger.debug(`Event Dispatched: ${event.eventType}`);
        } catch (e) {
          this._logger.warn(e);
        }
      });
    });
  }
}
