import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';

import { Request } from 'express';
import { Observable } from 'rxjs';

import { LoggingHelper } from '../helpers/logging.helper';
import { SecurityService } from '../services/security.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly _loggers = new Map<string, Logger>();

  constructor(private readonly _securityService: SecurityService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const logger = this.getLogger(context.getClass().name);
    const loggingHelper = new LoggingHelper({
      logger,
      securityService: this._securityService,
    });

    switch (context.getType()) {
      case 'http': {
        // Log all incoming HTTP requests
        const arg = context.getArgByIndex<Request>(0);
        const payload = {
          params: arg.params,
          query: arg.query,
          body: arg.body,
        };

        loggingHelper.logHttpRequestIngress(
          {
            method: arg.method,
            path: arg.path,
          },
          payload,
        );
        break;
      }
      case 'rpc': {
        // Log all incoming Kafka requests
        const topicName = context.getArgByIndex(1).getTopic();
        const payload = context.getArgByIndex(0);

        loggingHelper.logKafkaIngress(topicName, payload);
        break;
      }
      default:
        logger.warn(`Unhandled ContextType: ${context.getType()}`);
        break;
    }

    return next.handle();
  }

  private getLogger(name: string): Logger {
    if (!this._loggers.has(name)) {
      this._loggers.set(name, new Logger(name));
    }

    return <Logger>this._loggers.get(name);
  }
}
