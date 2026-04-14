import { ArgumentsHost } from '@nestjs/common';

import * as Sentry from '@sentry/nestjs';
import { firstValueFrom } from 'rxjs';

import { KafkaExceptionFilter } from './kafka-exception.filter';

jest.mock('@sentry/nestjs', () => ({
  captureException: jest.fn(),
}));

describe('KafkaExceptionFilter', () => {
  let filter: KafkaExceptionFilter;

  const buildHost = (context: unknown): ArgumentsHost =>
    ({
      switchToRpc: () => ({ getContext: () => context }),
    }) as unknown as ArgumentsHost;

  beforeEach(() => {
    jest.clearAllMocks();
    filter = new KafkaExceptionFilter();
  });

  it('captures with topic tag when context exposes getTopic', async () => {
    const error = new Error('bang');
    const host = buildHost({ getTopic: () => 'my.topic' });

    const result$ = filter.catch(error, host);

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      tags: { transport: 'kafka', topic: 'my.topic' },
    });

    await expect(firstValueFrom(result$)).rejects.toBe(error);
  });

  it('captures without topic tag when context lacks getTopic', async () => {
    const error = new Error('no topic');
    const host = buildHost({});

    const result$ = filter.catch(error, host);

    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      tags: { transport: 'kafka' },
    });

    await expect(firstValueFrom(result$)).rejects.toBe(error);
  });

  it('handles non-Error exceptions', async () => {
    const exception = 'string failure';
    const host = buildHost(undefined);

    const result$ = filter.catch(exception, host);

    expect(Sentry.captureException).toHaveBeenCalledWith(exception, {
      tags: { transport: 'kafka' },
    });

    await expect(firstValueFrom(result$)).rejects.toBe(exception);
  });
});
