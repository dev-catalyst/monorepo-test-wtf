import { CallHandler, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';

import { of } from 'rxjs';

import {
  RateLimiterService,
  TooManyRequestsException,
} from '@wtfstudios/common';

import { ServiceToken } from '../../di-tokens';
import {
  RATE_LIMIT_METADATA_KEY,
  type RateLimitMetadata,
} from '../decorators/rate-limit.decorator';
import type { ISessionContext } from '../services/session-context.service';
import { RateLimitInterceptor } from './rate-limit.interceptor';

describe('RateLimitInterceptor', () => {
  let interceptor: RateLimitInterceptor;
  let rateLimiterService: jest.Mocked<
    Pick<RateLimiterService, 'checkRateLimit'>
  >;
  let sessionContext: jest.Mocked<ISessionContext>;
  let reflector: jest.Mocked<Reflector>;
  let configService: jest.Mocked<ConfigService>;

  const mockCallHandler: CallHandler = { handle: () => of({}) };

  const mockResponseHeaders: Record<string, string | number> = {};
  const mockResponse = {
    setHeader: jest.fn((key: string, value: string | number) => {
      mockResponseHeaders[key] = value;
    }),
  };

  const mockHandler = jest.fn();
  const mockExecutionContext = {
    getHandler: () => mockHandler,
    switchToHttp: () => ({
      getResponse: () => mockResponse,
      getRequest: () => ({
        ip: '192.168.1.1', // NOSONAR
        socket: { remoteAddress: '192.168.1.1' }, // NOSONAR
      }),
    }),
  } as unknown as ExecutionContext;

  const metadata: RateLimitMetadata = {
    playerLimit: 60,
    merchantLimit: 600,
    windowSec: 60,
  };

  const allowedResult = {
    allowed: true,
    remaining: 50,
    resetAt: 1800000000,
    retryAfterSeconds: 0,
  };

  const deniedResult = {
    allowed: false,
    remaining: 0,
    resetAt: 1800000000,
    retryAfterSeconds: 60,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    Object.keys(mockResponseHeaders).forEach(
      (k) => delete mockResponseHeaders[k],
    );

    rateLimiterService = {
      checkRateLimit: jest.fn(),
    };

    sessionContext = {
      merchantId: 'merchant-1',
      playerId: 'player-1',
      sessionId: 'session-1',
      gameId: 'game-1',
      currency: 'USD',
      setSessionParams: jest.fn(),
      getSessionParams: jest.fn(),
    } as unknown as jest.Mocked<ISessionContext>;

    reflector = {
      get: jest.fn(),
    } as unknown as jest.Mocked<Reflector>;

    configService = {
      get: jest
        .fn()
        .mockImplementation(
          (key: string, defaultValue: number | string) => defaultValue,
        ),
    } as unknown as jest.Mocked<ConfigService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RateLimitInterceptor,
        { provide: Reflector, useValue: reflector },
        { provide: ConfigService, useValue: configService },
        {
          provide: ServiceToken.RATE_LIMITER_SERVICE,
          useValue: rateLimiterService,
        },
        {
          provide: ServiceToken.SESSION_CONTEXT_SERVICE,
          useValue: sessionContext,
        },
      ],
    }).compile();

    interceptor = module.get<RateLimitInterceptor>(RateLimitInterceptor);
  });

  it('should pass through when no @RateLimit() metadata is present', async () => {
    reflector.get.mockReturnValue(undefined);

    const result = await interceptor.intercept(
      mockExecutionContext,
      mockCallHandler,
    );

    expect(result).toBeDefined();
    expect(rateLimiterService.checkRateLimit).not.toHaveBeenCalled();
  });

  it('should pass through when RATE_LIMIT_ENABLED is false', async () => {
    configService.get.mockImplementation((key: string, defaultValue) => {
      if (key === 'RATE_LIMIT_ENABLED') return 'false';
      return defaultValue;
    });
    reflector.get.mockReturnValue(metadata);

    const result = await interceptor.intercept(
      mockExecutionContext,
      mockCallHandler,
    );

    expect(result).toBeDefined();
    expect(rateLimiterService.checkRateLimit).not.toHaveBeenCalled();
  });

  it('should enforce rate limits when RATE_LIMIT_ENABLED is true', async () => {
    configService.get.mockImplementation((key: string, defaultValue) => {
      if (key === 'RATE_LIMIT_ENABLED') return 'true';
      return defaultValue;
    });
    reflector.get.mockReturnValue(metadata);
    rateLimiterService.checkRateLimit
      .mockResolvedValueOnce({ ...allowedResult })
      .mockResolvedValueOnce({ ...allowedResult })
      .mockResolvedValueOnce({ ...allowedResult });

    await interceptor.intercept(mockExecutionContext, mockCallHandler);

    expect(rateLimiterService.checkRateLimit).toHaveBeenCalled();
  });

  it('should allow request and set rate limit headers when all checks pass', async () => {
    reflector.get.mockReturnValue(metadata);
    rateLimiterService.checkRateLimit
      .mockResolvedValueOnce({ ...allowedResult, remaining: 900 }) // global merchant
      .mockResolvedValueOnce({ ...allowedResult, remaining: 590 }) // per-endpoint merchant
      .mockResolvedValueOnce({ ...allowedResult, remaining: 55 }); // player

    await interceptor.intercept(mockExecutionContext, mockCallHandler);

    expect(mockResponse.setHeader).toHaveBeenCalledWith(
      'X-RateLimit-Limit',
      60,
    );
    expect(mockResponse.setHeader).toHaveBeenCalledWith(
      'X-RateLimit-Remaining',
      55,
    );
    expect(mockResponse.setHeader).toHaveBeenCalledWith(
      'X-RateLimit-Reset',
      1800000000,
    );
  });

  it('should check global merchant, per-endpoint merchant, and player limits', async () => {
    reflector.get.mockReturnValue(metadata);
    rateLimiterService.checkRateLimit
      .mockResolvedValueOnce({ ...allowedResult })
      .mockResolvedValueOnce({ ...allowedResult })
      .mockResolvedValueOnce({ ...allowedResult });

    await interceptor.intercept(mockExecutionContext, mockCallHandler);

    expect(rateLimiterService.checkRateLimit).toHaveBeenCalledTimes(3);
    expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
      expect.objectContaining({
        key: 'merchant:merchant-1:global',
        limit: 1000,
      }),
    );
    expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
      expect.objectContaining({
        key: expect.stringContaining('merchant:merchant-1:'),
        limit: 600,
      }),
    );
    expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
      expect.objectContaining({
        key: expect.stringContaining('player:merchant-1:player-1:session-1:'),
        limit: 60,
      }),
    );
  });

  it('should throw TooManyRequestsException when player limit is exceeded', async () => {
    reflector.get.mockReturnValue(metadata);
    rateLimiterService.checkRateLimit
      .mockResolvedValueOnce(allowedResult) // global merchant
      .mockResolvedValueOnce(allowedResult) // per-endpoint merchant
      .mockResolvedValueOnce(deniedResult); // player

    await expect(
      interceptor.intercept(mockExecutionContext, mockCallHandler),
    ).rejects.toThrow(TooManyRequestsException);

    expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 60);
  });

  it('should throw TooManyRequestsException when per-endpoint merchant limit is exceeded', async () => {
    reflector.get.mockReturnValue(metadata);
    rateLimiterService.checkRateLimit
      .mockResolvedValueOnce(allowedResult) // global merchant
      .mockResolvedValueOnce(deniedResult) // per-endpoint merchant
      .mockResolvedValueOnce(allowedResult); // player

    await expect(
      interceptor.intercept(mockExecutionContext, mockCallHandler),
    ).rejects.toThrow(TooManyRequestsException);

    expect(mockResponse.setHeader).toHaveBeenCalledWith(
      'X-RateLimit-Limit',
      600,
    );
    expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 60);
  });

  it('should throw TooManyRequestsException when global merchant limit is exceeded', async () => {
    reflector.get.mockReturnValue(metadata);
    rateLimiterService.checkRateLimit
      .mockResolvedValueOnce(deniedResult) // global merchant
      .mockResolvedValueOnce(allowedResult) // per-endpoint merchant
      .mockResolvedValueOnce(allowedResult); // player

    await expect(
      interceptor.intercept(mockExecutionContext, mockCallHandler),
    ).rejects.toThrow(TooManyRequestsException);

    expect(mockResponse.setHeader).toHaveBeenCalledWith(
      'X-RateLimit-Limit',
      1000,
    );
    expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 60);
  });

  it('should use the longer Retry-After when multiple limits are exceeded', async () => {
    reflector.get.mockReturnValue(metadata);
    rateLimiterService.checkRateLimit
      .mockResolvedValueOnce({
        ...deniedResult,
        retryAfterSeconds: 45,
      }) // global merchant
      .mockResolvedValueOnce({
        ...deniedResult,
        retryAfterSeconds: 30,
      }) // per-endpoint merchant
      .mockResolvedValueOnce({
        ...deniedResult,
        retryAfterSeconds: 90,
      }); // player

    await expect(
      interceptor.intercept(mockExecutionContext, mockCallHandler),
    ).rejects.toThrow(TooManyRequestsException);

    expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 90);
  });

  it('should read metadata from the correct handler via Reflector', async () => {
    reflector.get.mockReturnValue(metadata);
    rateLimiterService.checkRateLimit
      .mockResolvedValueOnce({ ...allowedResult })
      .mockResolvedValueOnce({ ...allowedResult })
      .mockResolvedValueOnce({ ...allowedResult });

    await interceptor.intercept(mockExecutionContext, mockCallHandler);

    expect(reflector.get).toHaveBeenCalledWith(
      RATE_LIMIT_METADATA_KEY,
      mockHandler,
    );
  });

  describe('IP-based rate limiting', () => {
    const ipMetadata: RateLimitMetadata = { useIp: true };

    const makeContextWithRequest = (reqOverride: object) =>
      ({
        getHandler: () => mockHandler,
        switchToHttp: () => ({
          getResponse: () => mockResponse,
          getRequest: () => reqOverride,
        }),
      }) as unknown as ExecutionContext;

    it('should use request IP as the rate limit key', async () => {
      reflector.get.mockReturnValue(ipMetadata);
      rateLimiterService.checkRateLimit.mockResolvedValue(allowedResult);

      await interceptor.intercept(mockExecutionContext, mockCallHandler);

      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledTimes(1);
      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'ip:192.168.1.1' }),
      );
    });

    it('should only perform a single IP check (no merchant check)', async () => {
      reflector.get.mockReturnValue(ipMetadata);
      rateLimiterService.checkRateLimit.mockResolvedValue(allowedResult);

      await interceptor.intercept(mockExecutionContext, mockCallHandler);

      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledTimes(1);
    });

    it('should fall back to socket.remoteAddress when request.ip is undefined', async () => {
      reflector.get.mockReturnValue(ipMetadata);
      rateLimiterService.checkRateLimit.mockResolvedValue(allowedResult);
      const ctx = makeContextWithRequest({
        ip: undefined,
        socket: { remoteAddress: '10.0.0.1' }, // NOSONAR
      });

      await interceptor.intercept(ctx, mockCallHandler);

      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'ip:10.0.0.1' }),
      );
    });

    it('should fall back to "unknown" when both ip and socket.remoteAddress are undefined', async () => {
      reflector.get.mockReturnValue(ipMetadata);
      rateLimiterService.checkRateLimit.mockResolvedValue(allowedResult);
      const ctx = makeContextWithRequest({ ip: undefined, socket: undefined });

      await interceptor.intercept(ctx, mockCallHandler);

      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'ip:unknown' }),
      );
    });

    it('should use default IP limit from ConfigService when not specified', async () => {
      reflector.get.mockReturnValue(ipMetadata);
      rateLimiterService.checkRateLimit.mockResolvedValue(allowedResult);

      await interceptor.intercept(mockExecutionContext, mockCallHandler);

      expect(configService.get).toHaveBeenCalledWith('RATE_LIMIT_IP_LIMIT', 30);
      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 30 }),
      );
    });

    it('should use explicit ipLimit when provided', async () => {
      reflector.get.mockReturnValue({ useIp: true, ipLimit: 10 });
      rateLimiterService.checkRateLimit.mockResolvedValue(allowedResult);

      await interceptor.intercept(mockExecutionContext, mockCallHandler);

      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
        expect.objectContaining({ limit: 10 }),
      );
      // ConfigService should NOT be called for IP_LIMIT when playerLimit is explicit
      expect(configService.get).not.toHaveBeenCalledWith(
        'RATE_LIMIT_IP_LIMIT',
        30,
      );
    });

    it('should use explicit windowSec when provided', async () => {
      reflector.get.mockReturnValue({ useIp: true, windowSec: 30 });
      rateLimiterService.checkRateLimit.mockResolvedValue(allowedResult);

      await interceptor.intercept(mockExecutionContext, mockCallHandler);

      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
        expect.objectContaining({ windowSec: 30 }),
      );
      expect(configService.get).not.toHaveBeenCalledWith(
        'RATE_LIMIT_WINDOW_SEC',
        60,
      );
    });

    it('should set X-RateLimit-* headers for IP-based requests', async () => {
      reflector.get.mockReturnValue(ipMetadata);
      rateLimiterService.checkRateLimit.mockResolvedValue({
        ...allowedResult,
        remaining: 25,
        resetAt: 1800000000,
        retryAfterSeconds: 0,
      });

      await interceptor.intercept(mockExecutionContext, mockCallHandler);

      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-RateLimit-Limit',
        30,
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-RateLimit-Remaining',
        25,
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'X-RateLimit-Reset',
        1800000000,
      );
    });

    it('should throw TooManyRequestsException when IP limit is exceeded', async () => {
      reflector.get.mockReturnValue(ipMetadata);
      rateLimiterService.checkRateLimit.mockResolvedValue(deniedResult);

      await expect(
        interceptor.intercept(mockExecutionContext, mockCallHandler),
      ).rejects.toThrow(TooManyRequestsException);

      expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', 60);
    });
  });

  describe('env var fallbacks for session-based limits', () => {
    it('should use default player, merchant, and global merchant limits from ConfigService when not specified', async () => {
      reflector.get.mockReturnValue({});
      rateLimiterService.checkRateLimit
        .mockResolvedValueOnce({ ...allowedResult })
        .mockResolvedValueOnce({ ...allowedResult })
        .mockResolvedValueOnce({ ...allowedResult });

      await interceptor.intercept(mockExecutionContext, mockCallHandler);

      expect(configService.get).toHaveBeenCalledWith(
        'RATE_LIMIT_PLAYER_LIMIT',
        60,
      );
      expect(configService.get).toHaveBeenCalledWith(
        'RATE_LIMIT_MERCHANT_LIMIT',
        600,
      );
      expect(configService.get).toHaveBeenCalledWith(
        'RATE_LIMIT_MERCHANT_GLOBAL_LIMIT',
        1000,
      );
    });

    it('should use explicit playerLimit, merchantLimit, and merchantGlobalLimit when provided', async () => {
      reflector.get.mockReturnValue({
        playerLimit: 10,
        merchantLimit: 100,
        merchantGlobalLimit: 500,
        windowSec: 30,
      });
      rateLimiterService.checkRateLimit
        .mockResolvedValueOnce({ ...allowedResult })
        .mockResolvedValueOnce({ ...allowedResult })
        .mockResolvedValueOnce({ ...allowedResult });

      await interceptor.intercept(mockExecutionContext, mockCallHandler);

      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
        expect.objectContaining({
          key: 'merchant:merchant-1:global',
          limit: 500,
        }),
      );
      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
        expect.objectContaining({
          key: expect.stringContaining('merchant:merchant-1:'),
          limit: 100,
        }),
      );
      expect(rateLimiterService.checkRateLimit).toHaveBeenCalledWith(
        expect.objectContaining({
          key: expect.stringContaining('player:merchant-1:player-1:session-1:'),
          limit: 10,
        }),
      );
      // ConfigService should NOT be called for limits when explicitly provided
      expect(configService.get).not.toHaveBeenCalledWith(
        'RATE_LIMIT_PLAYER_LIMIT',
        60,
      );
      expect(configService.get).not.toHaveBeenCalledWith(
        'RATE_LIMIT_MERCHANT_LIMIT',
        600,
      );
      expect(configService.get).not.toHaveBeenCalledWith(
        'RATE_LIMIT_MERCHANT_GLOBAL_LIMIT',
        1000,
      );
    });
  });
});
