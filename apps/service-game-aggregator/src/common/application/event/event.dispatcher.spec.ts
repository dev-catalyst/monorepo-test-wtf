import * as Sentry from '@sentry/nestjs';

import { Event } from '@wtfstudios/common';

import { type IMessageQueue } from '../message-queue.interface';
import { EventDispatcher } from './event.dispatcher';

jest.mock('@sentry/nestjs', () => ({
  captureException: jest.fn(),
}));

const flushImmediates = () => new Promise((resolve) => setImmediate(resolve));

describe('EventDispatcher', () => {
  let dispatcher: EventDispatcher;
  let messageQueue: jest.Mocked<IMessageQueue>;

  const makeEvent = (type = 'EVT'): Event<string, unknown> =>
    ({ eventType: type, payload: {} }) as Event<string, unknown>;

  beforeEach(() => {
    jest.clearAllMocks();
    messageQueue = { emit: jest.fn() } as unknown as jest.Mocked<IMessageQueue>;
    dispatcher = new EventDispatcher(messageQueue);
  });

  it('emits all registered events', async () => {
    const e1 = makeEvent('A');
    const e2 = makeEvent('B');
    dispatcher.register(e1);
    dispatcher.register(e2);

    dispatcher.dispatchEvents();
    await flushImmediates();

    expect(messageQueue.emit).toHaveBeenCalledTimes(2);
    expect(messageQueue.emit).toHaveBeenNthCalledWith(1, e1);
    expect(messageQueue.emit).toHaveBeenNthCalledWith(2, e2);
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('captures non-Error emit failures without crashing', async () => {
    const failing = makeEvent('STR');
    messageQueue.emit.mockImplementationOnce(() => {
      throw 'plain string';
    });

    dispatcher.register(failing);
    dispatcher.dispatchEvents();
    await flushImmediates();

    expect(Sentry.captureException).toHaveBeenCalledWith('plain string', {
      tags: { eventType: 'STR' },
      extra: { event: failing },
    });
  });

  it('captures emit failures to Sentry with event context and keeps processing', async () => {
    const error = new Error('kafka down');
    const failing = makeEvent('A');
    messageQueue.emit
      .mockImplementationOnce(() => {
        throw error;
      })
      .mockImplementationOnce(() => undefined);

    dispatcher.register(failing);
    dispatcher.register(makeEvent('B'));

    dispatcher.dispatchEvents();
    await flushImmediates();

    expect(messageQueue.emit).toHaveBeenCalledTimes(2);
    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      tags: { eventType: 'A' },
      extra: { event: failing },
    });
  });
});
