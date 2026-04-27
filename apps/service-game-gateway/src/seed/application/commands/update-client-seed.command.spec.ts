import { BusinessLogicException } from '@wtfstudios/common';

import { makeMetricsCollectorMock } from '../../../common/application/metrics/__test-helpers__/metrics-collector.mock';
import { GameSeed } from '../../domain/entities/game-seed.entity';
import { UpdateClientSeedCommand } from './update-client-seed.command';

describe('UpdateClientSeedCommand', () => {
  let command: UpdateClientSeedCommand;
  let mockSessionContext: { playerId: string; merchantId: string };
  let mockDbContext: {
    gameSeedRepository: {
      findActiveSeed: jest.Mock;
      updateClientSeed: jest.Mock;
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
      serverSeed: 'server-seed-hex',
      serverSeedHash: 'hash-of-server-seed',
      clientSeed: 'old-client-seed',
      nonce: 0,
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
        updateClientSeed: jest.fn(),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    command = new UpdateClientSeedCommand(mockSessionContext as any);
    (command as any)._dbContext = mockDbContext;
    (command as any)._eventDispatcher = { dispatchEvents: jest.fn() };
    (command as any)._metricsCollector = makeMetricsCollectorMock();
  });

  it('should update client seed when nonce is 0', async () => {
    const seed = makeSeed();
    const updatedSeed = makeSeed({ clientSeed: 'new-client-seed' });

    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(seed);
    mockDbContext.gameSeedRepository.updateClientSeed.mockResolvedValue(
      updatedSeed,
    );

    const result = await command.execute({
      client_seed: 'new-client-seed',
      hash: 'test-hash',
    });

    expect(result).toEqual({
      server_seed_hash: 'hash-of-server-seed',
      client_seed: 'new-client-seed',
    });
    expect(
      mockDbContext.gameSeedRepository.updateClientSeed,
    ).toHaveBeenCalledWith('seed-1', 'new-client-seed');
  });

  it('should throw when no active seed exists', async () => {
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(null);

    await expect(
      command.execute({ client_seed: 'new-seed', hash: 'test-hash' }),
    ).rejects.toThrow(BusinessLogicException);

    expect(
      mockDbContext.gameSeedRepository.updateClientSeed,
    ).not.toHaveBeenCalled();
  });

  it('should throw when seed has been used for bets (nonce > 0)', async () => {
    const usedSeed = makeSeed({ nonce: 3 });
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(usedSeed);

    await expect(
      command.execute({ client_seed: 'new-seed', hash: 'test-hash' }),
    ).rejects.toThrow(BusinessLogicException);

    expect(
      mockDbContext.gameSeedRepository.updateClientSeed,
    ).not.toHaveBeenCalled();
  });

  it('should rollback transaction on failure', async () => {
    mockDbContext.gameSeedRepository.findActiveSeed.mockResolvedValue(null);

    await expect(
      command.execute({ client_seed: 'new-seed', hash: 'test-hash' }),
    ).rejects.toThrow();

    expect(mockDbContext.rollbackTransaction).toHaveBeenCalled();
  });
});
