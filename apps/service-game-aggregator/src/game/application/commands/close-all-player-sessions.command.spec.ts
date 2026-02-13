import { CloseAllPlayerSessionsCommand } from './close-all-player-sessions.command';

describe('CloseAllPlayerSessionsCommand', () => {
  let command: CloseAllPlayerSessionsCommand;
  let dbContext: any;
  let eventDispatcher: any;

  beforeEach(() => {
    dbContext = {
      gameSessionRepository: {
        closeAllPlayerSessions: jest.fn(),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    eventDispatcher = {
      register: jest.fn(),
      dispatchEvents: jest.fn(),
    };

    command = new CloseAllPlayerSessionsCommand();
    (command as any)._dbContext = dbContext;
    (command as any)._eventDispatcher = eventDispatcher;
  });

  it('closes all active sessions and returns the count', async () => {
    dbContext.gameSessionRepository.closeAllPlayerSessions.mockResolvedValue(3);

    const result = await command.execute({
      playerId: 'player-1',
      merchantId: 'merchant-1',
    });

    expect(
      dbContext.gameSessionRepository.closeAllPlayerSessions,
    ).toHaveBeenCalledWith('player-1', 'merchant-1');
    expect(result).toEqual({ closed_count: 3 });
  });

  it('returns zero when no active sessions exist', async () => {
    dbContext.gameSessionRepository.closeAllPlayerSessions.mockResolvedValue(0);

    const result = await command.execute({
      playerId: 'player-1',
      merchantId: 'merchant-1',
    });

    expect(result).toEqual({ closed_count: 0 });
  });

  it('rolls back transaction on repository error', async () => {
    dbContext.gameSessionRepository.closeAllPlayerSessions.mockRejectedValue(
      new Error('db error'),
    );

    await expect(
      command.execute({
        playerId: 'player-1',
        merchantId: 'merchant-1',
      }),
    ).rejects.toThrow('db error');

    expect(dbContext.rollbackTransaction).toHaveBeenCalled();
    expect(eventDispatcher.dispatchEvents).not.toHaveBeenCalled();
  });
});
