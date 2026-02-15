import { CallHandler, ExecutionContext } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { of } from 'rxjs';

import { EmergencyShutdownException, ShutdownLevel } from '@wtfstudios/common';

import { type IShutdownStateService } from '../../application/services/shutdown-state.service';
import { ServiceToken } from '../../di-tokens';
import { type ISessionContext } from '../services/session-context.service';
import { ShutdownInterceptor } from './shutdown.interceptor';

describe('ShutdownInterceptor', () => {
  let interceptor: ShutdownInterceptor;
  let shutdownStateService: jest.Mocked<IShutdownStateService>;
  let sessionContext: jest.Mocked<ISessionContext>;

  const mockExecutionContext = {} as ExecutionContext;
  const mockCallHandler: CallHandler = {
    handle: () => of({}),
  };

  beforeEach(async () => {
    shutdownStateService = {
      isSystemShutdown: jest.fn(),
      isShutdown: jest.fn(),
    };

    sessionContext = {
      gameId: 'game-1',
      merchantId: 'merchant-1',
      playerId: 'player-1',
      sessionId: 'session-1',
      currency: 'USD',
      setSessionParams: jest.fn(),
    } as unknown as jest.Mocked<ISessionContext>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShutdownInterceptor,
        {
          provide: ServiceToken.SHUTDOWN_STATE_SERVICE,
          useValue: shutdownStateService,
        },
        {
          provide: ServiceToken.SESSION_CONTEXT_SERVICE,
          useValue: sessionContext,
        },
      ],
    }).compile();

    interceptor = module.get<ShutdownInterceptor>(ShutdownInterceptor);
  });

  it('should allow request when no shutdown is active', async () => {
    shutdownStateService.isShutdown.mockResolvedValue({ isShutdown: false });

    const result = await interceptor.intercept(
      mockExecutionContext,
      mockCallHandler,
    );

    expect(result).toBeDefined();
    expect(shutdownStateService.isShutdown).toHaveBeenCalledWith(
      'game-1',
      'merchant-1',
    );
  });

  it('should throw EmergencyShutdownException when shutdown is active', async () => {
    shutdownStateService.isShutdown.mockResolvedValue({
      isShutdown: true,
      level: ShutdownLevel.GAME,
      reason: 'game maintenance',
    });

    await expect(
      interceptor.intercept(mockExecutionContext, mockCallHandler),
    ).rejects.toThrow(EmergencyShutdownException);
  });

  it('should check all levels using gameId and merchantId from session context', async () => {
    shutdownStateService.isShutdown.mockResolvedValue({ isShutdown: false });

    await interceptor.intercept(mockExecutionContext, mockCallHandler);

    expect(shutdownStateService.isShutdown).toHaveBeenCalledWith(
      'game-1',
      'merchant-1',
    );
  });
});
