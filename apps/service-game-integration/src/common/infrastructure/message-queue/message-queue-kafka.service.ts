import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

import * as crypto from 'crypto';
import { Observable } from 'rxjs';

import { IMessageQueue } from '../../application/message-queue.interface';
import { DIToken } from '../../di-tokens';
import { Event } from '../../domain/event.interface';
import { LoggingHelper } from '../helpers/logging.helper';
import { SecurityService } from '../services/security.service';

@Injectable()
export class MessageQueueKafkaService implements IMessageQueue {
  private readonly _logger = new Logger(MessageQueueKafkaService.name);

  @Inject(SecurityService)
  private readonly securityService: SecurityService;
  private _loggingHelper: LoggingHelper;

  constructor(
    @Inject(DIToken.MESSAGE_QUEUE_CLIENT) private readonly _client: ClientProxy,
  ) {}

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
        securityService: this.securityService,
      });
    }

    return this._loggingHelper;
  }
}
