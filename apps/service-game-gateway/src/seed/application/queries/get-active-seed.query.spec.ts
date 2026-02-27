import { GameSeed } from '../../domain/entities/game-seed.entity';
import { GetActiveSeedQuery } from './get-active-seed.query';

describe('GetActiveSeedQuery', () => {
  let query: GetActiveSeedQuery;
  let mockSessionContext: { playerId: string; merchantId: string };
  let mockDbContext: {
    gameSeedRepository: { findActiveSeed: jest.Mock };
  };

  const makeSeed = (
    overrides?: Partial<ConstructorParameters<typeof GameSeed>[0]>,
  ) =>
    new GameSeed({
      id: 'seed-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'server-seed-hex',
      serverSeedHash: 'hash-of-server-seed',
      clientSeed: 'my-client-seed',
      nonce: 5,
      isActive: true,
      ...overrides,
    });

  beforeEach(() => {
    mockSessionContext = {
      playerId: 'player-1',
      merchantId: 'merchant-1',
    };
    mockDbContext = {
      gameSeedRepository: { findActiveSeed: jest.fn() },
    };

    query = new GetActiveSeedQuery(mockSessionContext as any);
    (query as any)._dbContext = mockDbContext;
  });

  it('should return active seed info when seed exists', async () => {
    const seed = makeSeed();
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(seed);

    const result = await query.execute({ hash: 'test-hash' });

    expect(result).toEqual({
      has_active_seed: true,
      server_seed_hash: 'hash-of-server-seed',
      client_seed: 'my-client-seed',
      nonce: 5,
    });
    expect(
      mockDbContext.gameSeedRepository.findActiveSeed,
    ).toHaveBeenCalledWith('player-1', 'merchant-1');
  });

  it('should not expose the raw server seed', async () => {
    const seed = makeSeed();
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(seed);

    const result = await query.execute({ hash: 'test-hash' });

    expect(result).not.toHaveProperty('server_seed');
    expect((result as any).server_seed).toBeUndefined();
  });

  it('should return has_active_seed=false when no seed exists', async () => {
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(null);

    const result = await query.execute({ hash: 'test-hash' });

    expect(result).toEqual({ has_active_seed: false });
    expect(result.server_seed_hash).toBeUndefined();
    expect(result.client_seed).toBeUndefined();
    expect(result.nonce).toBeUndefined();
  });
});
