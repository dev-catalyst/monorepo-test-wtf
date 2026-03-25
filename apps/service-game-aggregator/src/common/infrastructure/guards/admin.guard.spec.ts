import { ExecutionContext, UnauthorizedException } from '@nestjs/common';

import { ApiKey } from '../../../api-key/domain/entities/api-key.entity';
import { AdminGuard } from './admin.guard';

jest.mock('@sentry/node', () => ({
  captureException: jest.fn(),
}));

describe('AdminGuard', () => {
  const validateApiKeyMock = {
    execute: jest.fn(),
  };

  const apiKeyRepositoryMock = {
    findByKeyHash: jest.fn(),
    updateLastUsed: jest.fn(),
  };

  let guard: AdminGuard;

  const makeApiKey = (): ApiKey =>
    new ApiKey({
      id: 'key-id-1',
      name: 'Test Key',
      keyHash: 'somehashvalue',
      isActive: true,
      lastUsedAt: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });

  const makeContext = (
    headers: Record<string, string> = {},
  ): ExecutionContext => {
    const request = { headers };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  const VALID_KEY = 'a'.repeat(64); // 64 lowercase hex chars

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new AdminGuard(validateApiKeyMock, apiKeyRepositoryMock);
  });

  it('should throw UnauthorizedException when x-api-key header is missing', async () => {
    const context = makeContext({});

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw UnauthorizedException for a short non-hex value', async () => {
    const context = makeContext({ 'x-api-key': 'short' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw UnauthorizedException for a numeric string that is not 64 hex chars', async () => {
    const context = makeContext({ 'x-api-key': '123' });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw UnauthorizedException for a 64-char string with non-hex characters', async () => {
    const nonHexKey = 'g'.repeat(64); // 'g' is not a valid hex character
    const context = makeContext({ 'x-api-key': nonHexKey });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('should throw UnauthorizedException when query returns null (unknown key)', async () => {
    validateApiKeyMock.execute.mockResolvedValue(null);
    const context = makeContext({ 'x-api-key': VALID_KEY });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(validateApiKeyMock.execute).toHaveBeenCalledWith({ key: VALID_KEY });
  });

  it('should return true when query returns a valid ApiKey', async () => {
    const apiKey = makeApiKey();
    validateApiKeyMock.execute.mockResolvedValue(apiKey);
    apiKeyRepositoryMock.updateLastUsed.mockResolvedValue(undefined);

    const context = makeContext({ 'x-api-key': VALID_KEY });
    const result = await guard.canActivate(context);

    expect(result).toBe(true);
  });

  it('should attach the validated ApiKey to request[apiKey]', async () => {
    const apiKey = makeApiKey();
    validateApiKeyMock.execute.mockResolvedValue(apiKey);
    apiKeyRepositoryMock.updateLastUsed.mockResolvedValue(undefined);

    const request = { headers: { 'x-api-key': VALID_KEY } };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    await guard.canActivate(context);

    expect(request['apiKey']).toBe(apiKey);
  });

  it('should call updateLastUsed as fire-and-forget with the validated key id', async () => {
    const apiKey = makeApiKey();
    validateApiKeyMock.execute.mockResolvedValue(apiKey);
    apiKeyRepositoryMock.updateLastUsed.mockResolvedValue(undefined);

    const context = makeContext({ 'x-api-key': VALID_KEY });
    await guard.canActivate(context);

    expect(apiKeyRepositoryMock.updateLastUsed).toHaveBeenCalledWith(apiKey.id);
  });

  it('should not throw when updateLastUsed rejects (catches and logs)', async () => {
    const apiKey = makeApiKey();
    validateApiKeyMock.execute.mockResolvedValue(apiKey);

    const error = new Error('DB connection lost');
    apiKeyRepositoryMock.updateLastUsed.mockRejectedValue(error);

    const context = makeContext({ 'x-api-key': VALID_KEY });

    // canActivate should resolve successfully even if updateLastUsed fails
    await expect(guard.canActivate(context)).resolves.toBe(true);

    // Allow the fire-and-forget promise to settle
    await Promise.resolve();

    expect(apiKeyRepositoryMock.updateLastUsed).toHaveBeenCalledWith(apiKey.id);
  });
});
