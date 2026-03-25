import { createHash } from 'crypto';

import { ApiKey } from '../../domain/entities/api-key.entity';
import { ValidateApiKeyQuery } from './validate-api-key.query';

describe('ValidateApiKeyQuery', () => {
  const apiKeyRepositoryMock = {
    findByKeyHash: jest.fn(),
    updateLastUsed: jest.fn(),
  };

  let query: ValidateApiKeyQuery;

  beforeEach(() => {
    jest.clearAllMocks();
    query = new ValidateApiKeyQuery(apiKeyRepositoryMock);
  });

  const makeApiKey = (
    overrides: Partial<ConstructorParameters<typeof ApiKey>[0]> = {},
  ): ApiKey =>
    new ApiKey({
      id: 'key-id-1',
      name: 'Test Key',
      keyHash: 'somehashvalue',
      isActive: true,
      lastUsedAt: null,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      ...overrides,
    });

  it('should SHA-256 hash the input key before looking up', async () => {
    const rawKey = 'a'.repeat(64);
    const expectedHash = createHash('sha256').update(rawKey).digest('hex');

    apiKeyRepositoryMock.findByKeyHash.mockResolvedValue(null);

    await query.execute({ key: rawKey });

    expect(apiKeyRepositoryMock.findByKeyHash).toHaveBeenCalledWith(
      expectedHash,
    );
    expect(apiKeyRepositoryMock.findByKeyHash).toHaveBeenCalledTimes(1);
  });

  it('should return null when repository returns null', async () => {
    apiKeyRepositoryMock.findByKeyHash.mockResolvedValue(null);

    const result = await query.execute({ key: 'some-key-value' });

    expect(result).toBeNull();
  });

  it('should return ApiKey entity when repository finds a match', async () => {
    const apiKey = makeApiKey();
    apiKeyRepositoryMock.findByKeyHash.mockResolvedValue(apiKey);

    const result = await query.execute({ key: 'some-key-value' });

    expect(result).toBe(apiKey);
    expect(result).toBeInstanceOf(ApiKey);
  });
});
