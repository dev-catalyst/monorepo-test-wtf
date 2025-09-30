import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

import * as crypto from 'crypto';
import { Observable } from 'rxjs';

import { LoggingHelper, SecurityService } from '@wtfstudios/common';

import { IMessageQueue } from '../../application/message-queue.interface';
import { DIToken } from '../../di-tokens';
import { Event } from '../../domain/event.interface';

@Injectable()
export class MessageQueueKafkaService implements IMessageQueue {
  private readonly _logger = new Logger(MessageQueueKafkaService.name);

  @Inject(SecurityService)
  private readonly _securityService: SecurityService;
  private _loggingHelper: LoggingHelper;

  constructor(
    @Inject(DIToken.MESSAGE_QUEUE_CLIENT) private readonly _client: ClientProxy,
  ) {}

  subscribeToResponseOf(event: Event<unknown>): void {
    this._logger.debug(`subscribeToResponseOf: ${event.eventType}`);
    // this._client.subscribeToResponseOf(event.eventType);
  }

  emit<TResult>(event: Event<unknown>): Observable<TResult> {
    const key: string = this.getContext(event.payload);

    this.getLoggingHelper().logKafkaEgress(event.eventType, event.payload);

    return this._client.emit(event.eventType, {
      key,
      value: {
        ...event.payload,
        context: key,
      },
    });
  }

  requestWithResponse<TResult = unknown>(
    event: Event<unknown>,
  ): Observable<TResult> {
    const key: string = this.getContext(event.payload);

    this.getLoggingHelper().logKafkaEgress(event.eventType, event.payload);

    return this._client.send(event.eventType, {
      key,
      value: {
        ...event.payload,
        context: key,
      },
    });
  }

  private getContext<T>(value: T): string {
    if (typeof value === 'object' && value !== null && 'context' in value) {
      return value.context as string;
    }
    return crypto.randomUUID();
  }

  private getLoggingHelper(): LoggingHelper {
    if (!this._loggingHelper) {
      this._loggingHelper = new LoggingHelper({
        logger: this._logger,
        securityService: this._securityService,
      });
    }

    return this._loggingHelper;
  }
}
