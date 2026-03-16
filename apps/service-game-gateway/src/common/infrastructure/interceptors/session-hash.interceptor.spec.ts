import { ExecutionContext } from '@nestjs/common';

import { of } from 'rxjs';

import {
  ApiErrorCode,
  AuthBlockedException,
  AuthFailureTrackerService,
  BusinessLogicException,
  SecurityService,
} from '@wtfstudios/common';

import { SessionHashInterceptor } from './session-hash.interceptor';

const mockResponse = { setHeader: jest.fn() };

function buildContext(
  override: Record<string, unknown> = {},
): ExecutionContext {
  const request = {
    ip: '192.0.2.1',
    url: '/gateway/play',
    body: {},
    query: {},
    ...override,
  };
  return {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => mockResponse,
    }),
  } as unknown as ExecutionContext;
}

describe('SessionHashInterceptor', () => {
  let interceptor: SessionHashInterceptor;

  const mockSecurityService = {
    decrypt: jest.fn(),
  };

  const mockSessionContext = {
    setSessionParams: jest.fn(),
  };

  const mockAuthTracker = {
    isBlocked: jest.fn().mockResolvedValue(null),
    recordFailure: jest.fn().mockResolvedValue(undefined),
    clearFailures: jest.fn().mockResolvedValue(undefined),
  };

  const mockCallHandler = {
    handle: jest.fn().mockReturnValue(of('ok')),
  };

  const validSession = {
    currency: 'USD',
    session_id: 'session-1',
    game_id: 'game-1',
    player_id: 'player-1',
    merchant_id: 'merchant-1',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockResponse.setHeader.mockClear();
    mockAuthTracker.isBlocked.mockResolvedValue(null);

    interceptor = new SessionHashInterceptor(
      mockSecurityService as unknown as SecurityService,
      mockSessionContext as any,
      mockAuthTracker as unknown as AuthFailureTrackerService,
    );
  });

  it('should throw BusinessLogicException when hash is missing', async () => {
    const ctx = buildContext();

    await expect(
      interceptor.intercept(ctx, mockCallHandler as any),
    ).rejects.toThrow(BusinessLogicException);

    expect(mockAuthTracker.isBlocked).not.toHaveBeenCalled();
  });

  it('should throw AuthBlockedException when IP is blocked', async () => {
    mockAuthTracker.isBlocked.mockResolvedValue({
      reason: 'Auto-blocked',
      blockedAt: '2026-03-06T00:00:00.000Z',
      blockedUntil: '2026-03-06T00:15:00.000Z',
    });

    const ctx = buildContext({ body: { hash: 'some-hash' } });

    await expect(
      interceptor.intercept(ctx, mockCallHandler as any),
    ).rejects.toThrow(AuthBlockedException);

    expect(mockSecurityService.decrypt).not.toHaveBeenCalled();
    expect(mockResponse.setHeader).toHaveBeenCalledWith(
      'Retry-After',
      expect.any(Number),
    );
  });

  it('should throw BusinessLogicException and record failure when hash decryption fails', async () => {
    mockSecurityService.decrypt.mockImplementation(() => {
      throw new Error('Decryption failed');
    });

    const ctx = buildContext({ body: { hash: 'bad-hash' } });

    await expect(
      interceptor.intercept(ctx, mockCallHandler as any),
    ).rejects.toThrow(BusinessLogicException);

    expect(mockAuthTracker.recordFailure).toHaveBeenCalledWith(
      'session:192.0.2.1',
      expect.objectContaining({
        ip: '192.0.2.1',
        errorCode: ApiErrorCode.GAME_SESSION_INVALID,
      }),
    );
  });

  it('should throw BusinessLogicException when decrypted JSON has missing required field', async () => {
    const incomplete = { ...validSession, player_id: undefined };
    mockSecurityService.decrypt.mockReturnValue(JSON.stringify(incomplete));

    const ctx = buildContext({ body: { hash: 'valid-hash' } });

    await expect(
      interceptor.intercept(ctx, mockCallHandler as any),
    ).rejects.toThrow(BusinessLogicException);
  });

  it('should set session context and clear failures on valid hash', async () => {
    mockSecurityService.decrypt.mockReturnValue(JSON.stringify(validSession));

    const ctx = buildContext({ body: { hash: 'valid-hash' } });

    await interceptor.intercept(ctx, mockCallHandler as any);

    expect(mockSessionContext.setSessionParams).toHaveBeenCalledWith(
      validSession,
    );
    expect(mockAuthTracker.clearFailures).toHaveBeenCalledWith(
      'session:192.0.2.1',
    );
    expect(mockCallHandler.handle).toHaveBeenCalled();
  });

  it('should read hash from query when not in body', async () => {
    mockSecurityService.decrypt.mockReturnValue(JSON.stringify(validSession));

    const ctx = buildContext({ query: { hash: 'query-hash' } });

    await interceptor.intercept(ctx, mockCallHandler as any);

    expect(mockSecurityService.decrypt).toHaveBeenCalledWith('query-hash');
  });

  it('should use "unknown" as identifier when request.ip is missing', async () => {
    mockSecurityService.decrypt.mockImplementation(() => {
      throw new Error('bad');
    });

    const ctx = buildContext({ ip: undefined, body: { hash: 'bad-hash' } });

    await expect(
      interceptor.intercept(ctx, mockCallHandler as any),
    ).rejects.toThrow(BusinessLogicException);

    expect(mockAuthTracker.recordFailure).toHaveBeenCalledWith(
      'session:unknown',
      expect.any(Object),
    );
  });
});
