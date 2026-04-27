import { makeMetricsCollectorMock } from '../../../common/application/metrics/__test-helpers__/metrics-collector.mock';
import { GameSeed } from '../../domain/entities/game-seed.entity';
import { RotateSeedCommand } from './rotate-seed.command';

describe('RotateSeedCommand', () => {
  let command: RotateSeedCommand;
  let mockSessionContext: { playerId: string; merchantId: string };
  let mockDbContext: {
    gameSeedRepository: {
      findActiveSeed: jest.Mock;
      deactivateAndReveal: jest.Mock;
      create: jest.Mock;
    };
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
  };

  const makeSeed = (
    overrides?: Partial<ConstructorParameters<typeof GameSeed>[0]>,
  ) =>
    new GameSeed({
      id: 'seed-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'old-server-seed',
      serverSeedHash: 'old-hash',
      clientSeed: 'old-client-seed',
      nonce: 10,
      isActive: true,
      ...overrides,
    });

  beforeEach(() => {
    mockSessionContext = {
      playerId: 'player-1',
      merchantId: 'merchant-1',
    };
    mockDbContext = {
      gameSeedRepository: {
        findActiveSeed: jest.fn(),
        deactivateAndReveal: jest.fn(),
        create: jest.fn(),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    command = new RotateSeedCommand(mockSessionContext as any);
    (command as any)._dbContext = mockDbContext;
    (command as any)._eventDispatcher = { dispatchEvents: jest.fn() };
    (command as any)._metricsCollector = makeMetricsCollectorMock();
  });

  it('should deactivate old seed, reveal server seed, and create new pair', async () => {
    const oldSeed = makeSeed();
    const revealedSeed = makeSeed({ isActive: false, revealedAt: new Date() });
    const newSeed = new GameSeed({
      id: 'seed-2',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'new-server-seed',
      serverSeedHash: 'new-hash',
      clientSeed: 'auto-generated-client-seed',
      nonce: 0,
    });

    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(oldSeed);
    mockDbContext.gameSeedRepository.deactivateAndReveal.mockResolvedValue(
      revealedSeed,
    );
    mockDbContext.gameSeedRepository.create.mockResolvedValue(newSeed);

    const result = await command.execute({ hash: 'test-hash' });

    expect(result.previous_seed).toEqual({
      server_seed: 'old-server-seed',
      server_seed_hash: 'old-hash',
      client_seed: 'old-client-seed',
      nonce: 10,
    });
    expect(result.new_seed).toEqual({
      server_seed_hash: 'new-hash',
      client_seed: 'auto-generated-client-seed',
    });
    expect(
      mockDbContext.gameSeedRepository.deactivateAndReveal,
    ).toHaveBeenCalledWith('seed-1');
    expect(mockDbContext.gameSeedRepository.create).toHaveBeenCalled();
  });

  it('should create new pair without previous_seed when no active seed exists', async () => {
    const newSeed = new GameSeed({
      id: 'seed-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'new-server-seed',
      serverSeedHash: 'new-hash',
      clientSeed: 'auto-client',
      nonce: 0,
    });

    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(null);
    mockDbContext.gameSeedRepository.create.mockResolvedValue(newSeed);

    const result = await command.execute({ hash: 'test-hash' });

    expect(result.previous_seed).toBeUndefined();
    expect(result.new_seed).toEqual({
      server_seed_hash: 'new-hash',
      client_seed: 'auto-client',
    });
    expect(
      mockDbContext.gameSeedRepository.deactivateAndReveal,
    ).not.toHaveBeenCalled();
  });

  it('should accept custom client seed for the new pair', async () => {
    const newSeed = new GameSeed({
      id: 'seed-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'new-server-seed',
      serverSeedHash: 'new-hash',
      clientSeed: 'my-custom-seed',
      nonce: 0,
    });

    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(null);
    mockDbContext.gameSeedRepository.create.mockResolvedValue(newSeed);

    const result = await command.execute({
      client_seed: 'my-custom-seed',
      hash: 'test-hash',
    });

    expect(result.new_seed.client_seed).toBe('my-custom-seed');
  });

  it('should not expose the new server seed in the response', async () => {
    const newSeed = new GameSeed({
      id: 'seed-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      serverSeed: 'secret-server-seed',
      serverSeedHash: 'new-hash',
      clientSeed: 'client',
      nonce: 0,
    });

    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(null);
    mockDbContext.gameSeedRepository.create.mockResolvedValue(newSeed);

    const result = await command.execute({ hash: 'test-hash' });

    expect((result.new_seed as any).server_seed).toBeUndefined();
  });

  it('should rollback transaction on failure', async () => {
    mockDbContext.gameSeedRepository.findActiveSeed.mockRejectedValue(
      new Error('DB error'),
    );

    await expect(command.execute({ hash: 'test-hash' })).rejects.toThrow();

    expect(mockDbContext.rollbackTransaction).toHaveBeenCalled();
  });
});
