import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { ClearShutdownCacheCommand } from './clear-shutdown-cache.command';

describe('ClearShutdownCacheCommand', () => {
  let command: ClearShutdownCacheCommand;
  let shutdownCache: any;
  let dbContext: any;
  let eventDispatcher: any;

  beforeEach(() => {
    shutdownCache = {
      clearShutdown: jest.fn(),
    };

    dbContext = {
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    eventDispatcher = {
      dispatchEvents: jest.fn(),
    };

    command = new ClearShutdownCacheCommand(shutdownCache);
    (command as any)._dbContext = dbContext;
    (command as any)._eventDispatcher = eventDispatcher;
  });

  it('calls clearShutdown with level, gameId, and merchantId', async () => {
    await command.execute({
      level: ShutdownLevel.GAME_MERCHANT,
      gameId: 'game-1',
      merchantId: 'merchant-1',
    });

    expect(shutdownCache.clearShutdown).toHaveBeenCalledWith(
      ShutdownLevel.GAME_MERCHANT,
      'game-1',
      'merchant-1',
    );
  });

  it('handles input with only level (no gameId or merchantId)', async () => {
    await command.execute({
      level: ShutdownLevel.SYSTEM,
    });

    expect(shutdownCache.clearShutdown).toHaveBeenCalledWith(
      ShutdownLevel.SYSTEM,
      undefined,
      undefined,
    );
  });

  it('rolls back transaction if clearShutdown throws', async () => {
    shutdownCache.clearShutdown.mockRejectedValue(new Error('cache error'));

    await expect(
      command.execute({ level: ShutdownLevel.SYSTEM }),
    ).rejects.toThrow('cache error');

    expect(dbContext.rollbackTransaction).toHaveBeenCalled();
    expect(eventDispatcher.dispatchEvents).not.toHaveBeenCalled();
  });
});
