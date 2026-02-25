import {
  BusinessLogicException,
  ResourceNotFoundException,
} from '@wtfstudios/common';

import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';
import { InvalidationReason } from '../../domain/enums/invalidation-reason.enum';
import { InvalidateSessionCommand } from './invalidate-session.command';

describe('InvalidateSessionCommand', () => {
  let command: InvalidateSessionCommand;
  let dbContext: any;
  let eventDispatcher: any;
  let request: any;
  let sessionActivityService: any;

  beforeEach(() => {
    dbContext = {
      gameSessionRepository: {
        get: jest.fn(),
        updateStatusIfNot: jest.fn(),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    eventDispatcher = {
      register: jest.fn(),
      dispatchEvents: jest.fn(),
    };

    request = {
      headers: { 'x-merchant-id': 'merchant-1' },
    };

    sessionActivityService = {
      logActivity: jest.fn(),
    };

    command = new InvalidateSessionCommand(request, sessionActivityService);
    (command as any)._dbContext = dbContext;
    (command as any)._eventDispatcher = eventDispatcher;
  });

  it('invalidates a session and returns success', async () => {
    const session = { gameSessionId: 'session-1', merchantId: 'merchant-1' };
    const updatedSession = {
      ...session,
      status: GameSessionStatus.REVOKED,
      invalidateSession: jest.fn(),
    };

    dbContext.gameSessionRepository.get.mockResolvedValue(session);
    dbContext.gameSessionRepository.updateStatusIfNot.mockResolvedValue(
      updatedSession,
    );

    const result = await command.execute({
      sessionId: 'session-1',
      reason: InvalidationReason.MERCHANT_REQUEST,
    });

    expect(result).toEqual({ success: true });
    expect(dbContext.gameSessionRepository.get).toHaveBeenCalledWith({
      gameSessionId: 'session-1',
      merchantId: 'merchant-1',
    });
    expect(
      dbContext.gameSessionRepository.updateStatusIfNot,
    ).toHaveBeenCalledWith('session-1', GameSessionStatus.REVOKED);
  });

  it('throws ResourceNotFoundException when session does not exist', async () => {
    dbContext.gameSessionRepository.get.mockResolvedValue(null);

    await expect(
      command.execute({
        sessionId: 'nonexistent',
        reason: InvalidationReason.MERCHANT_REQUEST,
      }),
    ).rejects.toThrow(ResourceNotFoundException);
  });

  it('throws BusinessLogicException when session is already invalidated', async () => {
    dbContext.gameSessionRepository.get.mockResolvedValue({
      gameSessionId: 'session-1',
    });
    dbContext.gameSessionRepository.updateStatusIfNot.mockResolvedValue(null);

    await expect(
      command.execute({
        sessionId: 'session-1',
        reason: InvalidationReason.MERCHANT_REQUEST,
      }),
    ).rejects.toThrow(BusinessLogicException);
  });

  it('registers an invalidation event on success', async () => {
    const updatedSession = {
      gameSessionId: 'session-1',
      status: GameSessionStatus.REVOKED,
      invalidateSession: jest.fn(),
    };

    dbContext.gameSessionRepository.get.mockResolvedValue({
      gameSessionId: 'session-1',
    });
    dbContext.gameSessionRepository.updateStatusIfNot.mockResolvedValue(
      updatedSession,
    );

    await command.execute({
      sessionId: 'session-1',
      reason: InvalidationReason.MERCHANT_REQUEST,
    });

    expect(updatedSession.invalidateSession).toHaveBeenCalledWith(
      eventDispatcher,
    );
  });

  it('logs INVALIDATED activity with session details', async () => {
    const session = {
      gameSessionId: 'session-1',
      merchantId: 'merchant-1',
      playerId: 'player-1',
      gameId: 'game-1',
    };
    const updatedSession = {
      ...session,
      status: GameSessionStatus.REVOKED,
      invalidateSession: jest.fn(),
    };

    dbContext.gameSessionRepository.get.mockResolvedValue(session);
    dbContext.gameSessionRepository.updateStatusIfNot.mockResolvedValue(
      updatedSession,
    );

    await command.execute({
      sessionId: 'session-1',
      reason: InvalidationReason.MERCHANT_REQUEST,
      notes: 'test note',
    });

    expect(sessionActivityService.logActivity).toHaveBeenCalledWith(
      'session-1',
      GameSessionActivityType.INVALIDATED,
      {
        reason: InvalidationReason.MERCHANT_REQUEST,
        notes: 'test note',
        merchantId: 'merchant-1',
        playerId: 'player-1',
        gameId: 'game-1',
      },
    );
  });
});
