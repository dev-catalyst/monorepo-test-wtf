import { ExecutionContext } from '@nestjs/common';

import { Counter } from 'prom-client';
import { of } from 'rxjs';

import {
  ApiErrorCode,
  AuthBlockedException,
  AuthFailureTrackerService,
  BusinessLogicException,
  SecurityService,
} from '@wtfstudios/common';

import { SessionCacheService } from '../../../application/services/session-cache.service';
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

  const mockSessionCache = {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    touch: jest.fn().mockResolvedValue(undefined),
  };

  const mockCacheHitCounter = { inc: jest.fn() };
  const mockCacheMissCounter = { inc: jest.fn() };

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
    mockSessionCache.get.mockResolvedValue(null);

    interceptor = new SessionHashInterceptor(
      mockSecurityService as unknown as SecurityService,
      mockSessionContext as any,
      mockAuthTracker as unknown as AuthFailureTrackerService,
      mockSessionCache as unknown as SessionCacheService,
      mockCacheHitCounter as unknown as Counter,
      mockCacheMissCounter as unknown as Counter,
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

  it('should set session context and clear failures on valid hash (cache miss)', async () => {
    mockSecurityService.decrypt.mockReturnValue(JSON.stringify(validSession));

    const ctx = buildContext({ body: { hash: 'valid-hash' } });

    await interceptor.intercept(ctx, mockCallHandler as any);

    expect(mockSessionContext.setSessionParams).toHaveBeenCalledWith(
      validSession,
    );
    expect(mockAuthTracker.clearFailures).toHaveBeenCalledWith(
      'session:192.0.2.1',
    );
    expect(mockSessionCache.set).toHaveBeenCalledWith(
      'valid-hash',
      validSession,
    );
    expect(mockCacheMissCounter.inc).toHaveBeenCalled();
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

  // --- Cache-specific tests ---

  it('should return cached session on cache hit without decrypting', async () => {
    mockSessionCache.get.mockResolvedValue(validSession);

    const ctx = buildContext({ body: { hash: 'cached-hash' } });

    await interceptor.intercept(ctx, mockCallHandler as any);

    expect(mockSecurityService.decrypt).not.toHaveBeenCalled();
    expect(mockSessionContext.setSessionParams).toHaveBeenCalledWith(
      validSession,
    );
    expect(mockSessionCache.touch).toHaveBeenCalledWith(
      'cached-hash',
      validSession.session_id,
    );
    expect(mockCacheHitCounter.inc).toHaveBeenCalled();
    expect(mockCacheMissCounter.inc).not.toHaveBeenCalled();
    expect(mockAuthTracker.clearFailures).toHaveBeenCalledWith(
      'session:192.0.2.1',
    );
    expect(mockCallHandler.handle).toHaveBeenCalled();
  });

  it('should decrypt and cache on cache miss', async () => {
    mockSessionCache.get.mockResolvedValue(null);
    mockSecurityService.decrypt.mockReturnValue(JSON.stringify(validSession));

    const ctx = buildContext({ body: { hash: 'new-hash' } });

    await interceptor.intercept(ctx, mockCallHandler as any);

    expect(mockSecurityService.decrypt).toHaveBeenCalledWith('new-hash');
    expect(mockSessionCache.set).toHaveBeenCalledWith('new-hash', validSession);
    expect(mockCacheMissCounter.inc).toHaveBeenCalled();
    expect(mockCacheHitCounter.inc).not.toHaveBeenCalled();
  });

  it('should throw when cached session has missing required field', async () => {
    const incomplete = { ...validSession, player_id: undefined };
    mockSessionCache.get.mockResolvedValue(incomplete);

    const ctx = buildContext({ body: { hash: 'bad-cache-hash' } });

    await expect(
      interceptor.intercept(ctx, mockCallHandler as any),
    ).rejects.toThrow(BusinessLogicException);

    expect(mockSecurityService.decrypt).not.toHaveBeenCalled();
  });
});
