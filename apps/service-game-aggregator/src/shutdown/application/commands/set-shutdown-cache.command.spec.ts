import { Shutdown } from '../../domain/entities/shutdown.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { SetShutdownCacheCommand } from './set-shutdown-cache.command';

describe('SetShutdownCacheCommand', () => {
  let command: SetShutdownCacheCommand;
  let shutdownCache: any;
  let dbContext: any;
  let eventDispatcher: any;

  beforeEach(() => {
    shutdownCache = {
      setShutdown: jest.fn(),
    };

    dbContext = {
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    eventDispatcher = {
      dispatchEvents: jest.fn(),
    };

    command = new SetShutdownCacheCommand(shutdownCache);
    (command as any)._dbContext = dbContext;
    (command as any)._eventDispatcher = eventDispatcher;
  });

  it('creates a Shutdown entity with isActive:true and calls setShutdown', async () => {
    await command.execute({
      shutdownId: 'sd-1',
      level: ShutdownLevel.SYSTEM,
      reason: 'maintenance',
    });

    expect(shutdownCache.setShutdown).toHaveBeenCalledTimes(1);
    const arg: Shutdown = shutdownCache.setShutdown.mock.calls[0][0];
    expect(arg.shutdownId).toBe('sd-1');
    expect(arg.level).toBe(ShutdownLevel.SYSTEM);
    expect(arg.isActive).toBe(true);
    expect(arg.reason).toBe('maintenance');
  });

  it('passes optional gameId and merchantId through', async () => {
    await command.execute({
      shutdownId: 'sd-2',
      level: ShutdownLevel.GAME_MERCHANT,
      gameId: 'game-1',
      merchantId: 'merchant-1',
      reason: 'specific issue',
    });

    const arg: Shutdown = shutdownCache.setShutdown.mock.calls[0][0];
    expect(arg.gameId).toBe('game-1');
    expect(arg.merchantId).toBe('merchant-1');
  });

  it('rolls back transaction if setShutdown throws', async () => {
    shutdownCache.setShutdown.mockRejectedValue(new Error('cache error'));

    await expect(
      command.execute({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
      }),
    ).rejects.toThrow('cache error');

    expect(dbContext.rollbackTransaction).toHaveBeenCalled();
    expect(eventDispatcher.dispatchEvents).not.toHaveBeenCalled();
  });
});
