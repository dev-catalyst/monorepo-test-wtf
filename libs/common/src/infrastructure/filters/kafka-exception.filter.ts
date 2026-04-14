import {
  type ArgumentsHost,
  Catch,
  ExceptionFilter,
  Logger,
} from '@nestjs/common';

import * as Sentry from '@sentry/nestjs';
import { throwError } from 'rxjs';

@Catch()
export class KafkaExceptionFilter implements ExceptionFilter {
  private readonly _logger = new Logger(KafkaExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const rpc = host.switchToRpc();
    const pattern = (
      rpc.getContext() as { getTopic?: () => string } | undefined
    )?.getTopic?.();

    this._logger.error(
      `Kafka handler failed${pattern ? ` (topic=${pattern})` : ''}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    Sentry.captureException(exception, {
      tags: { transport: 'kafka', ...(pattern ? { topic: pattern } : {}) },
    });

    return throwError(() => exception);
  }
}
