import {
  BusinessLogicException,
  ResourceNotFoundException,
} from '@wtfstudios/common';

import { GameSessionStatus } from '../../domain/enums/game-session.enum';
import { UpdateGameSessionCommand } from './update-game-session.command';

describe('UpdateGameSessionCommand', () => {
  let command: UpdateGameSessionCommand;
  let dbContext: any;
  let eventDispatcher: any;
  let jobQueue: any;

  beforeEach(() => {
    dbContext = {
      gameSessionRepository: {
        get: jest.fn(),
        updateStatus: jest.fn(),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    eventDispatcher = {
      register: jest.fn(),
      dispatchEvents: jest.fn(),
    };

    jobQueue = {
      add: jest.fn(),
    };

    command = new UpdateGameSessionCommand(jobQueue);
    (command as any)._dbContext = dbContext;
    (command as any)._eventDispatcher = eventDispatcher;
  });

  it('updates session to ACTIVE and schedules expiry job', async () => {
    const session = {
      gameSessionId: 'session-1',
      status: GameSessionStatus.INITIATED,
    };
    dbContext.gameSessionRepository.get.mockResolvedValue(session);
    dbContext.gameSessionRepository.updateStatus.mockResolvedValue({
      ...session,
      status: GameSessionStatus.ACTIVE,
    });

    await command.execute({ gameSessionId: 'session-1' });

    expect(dbContext.gameSessionRepository.updateStatus).toHaveBeenCalledWith(
      'session-1',
      GameSessionStatus.ACTIVE,
    );
    expect(jobQueue.add).toHaveBeenCalledWith(
      expect.any(String),
      { sessionId: 'session-1' },
      expect.objectContaining({
        delay: expect.any(Number),
        jobId: expect.stringContaining('session-1'),
      }),
    );
  });

  it('throws ResourceNotFoundException when session does not exist', async () => {
    dbContext.gameSessionRepository.get.mockResolvedValue(null);

    await expect(
      command.execute({ gameSessionId: 'nonexistent' }),
    ).rejects.toThrow(ResourceNotFoundException);
  });

  it('throws BusinessLogicException when session is not in INITIATED status', async () => {
    dbContext.gameSessionRepository.get.mockResolvedValue({
      gameSessionId: 'session-1',
      status: GameSessionStatus.ACTIVE,
    });

    await expect(
      command.execute({ gameSessionId: 'session-1' }),
    ).rejects.toThrow(BusinessLogicException);

    expect(dbContext.gameSessionRepository.updateStatus).not.toHaveBeenCalled();
  });

  it('rolls back transaction on error', async () => {
    dbContext.gameSessionRepository.get.mockResolvedValue({
      gameSessionId: 'session-1',
      status: GameSessionStatus.INITIATED,
    });
    dbContext.gameSessionRepository.updateStatus.mockRejectedValue(
      new Error('db error'),
    );

    await expect(
      command.execute({ gameSessionId: 'session-1' }),
    ).rejects.toThrow('db error');

    expect(dbContext.rollbackTransaction).toHaveBeenCalled();
    expect(eventDispatcher.dispatchEvents).not.toHaveBeenCalled();
  });
});
