import { GameSeed } from '../../domain/entities/game-seed.entity';
import { GameSeedMapper } from './game-seed.mapper';
import { GameSeedRepository } from './game-seed.repository';

describe('GameSeedRepository', () => {
  let repository: GameSeedRepository;
  let mockRepositoryTx: {
    create: jest.Mock;
    findFirst: jest.Mock;
    update: jest.Mock;
  };

  const dbEntity = {
    id: 'seed-1',
    player_id: 'player-1',
    merchant_id: 'merchant-1',
    server_seed: 'server-seed-hex',
    server_seed_hash: 'hash-of-server-seed',
    client_seed: 'my-client-seed',
    nonce: 0,
    is_active: true,
    revealed_at: null,
    created_at: new Date('2026-01-01'),
    updated_at: new Date('2026-01-01'),
  };

  beforeEach(() => {
    mockRepositoryTx = {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    };

    repository = new GameSeedRepository({} as any, {} as any);
    Object.defineProperty(repository, 'repositoryTx', {
      get: () => mockRepositoryTx,
    });
  });

  describe('create', () => {
    it('should create a game seed and return mapped DTO', async () => {
      mockRepositoryTx.create.mockResolvedValue(dbEntity);

      const input = new GameSeed({
        playerId: 'player-1',
        merchantId: 'merchant-1',
        serverSeed: 'server-seed-hex',
        serverSeedHash: 'hash-of-server-seed',
        clientSeed: 'my-client-seed',
      });

      const result = await repository.create(input);

      expect(mockRepositoryTx.create).toHaveBeenCalledWith({
        data: GameSeedMapper.toCreateEntity(input),
      });
      expect(result).toBeInstanceOf(GameSeed);
      expect(result.playerId).toBe('player-1');
    });
  });

  describe('findActiveSeed', () => {
    it('should find active seed for player and merchant', async () => {
      mockRepositoryTx.findFirst.mockResolvedValue(dbEntity);

      const result = await repository.findActiveSeed('player-1', 'merchant-1');

      expect(mockRepositoryTx.findFirst).toHaveBeenCalledWith({
        where: {
          player_id: 'player-1',
          merchant_id: 'merchant-1',
          is_active: true,
        },
      });
      expect(result).toBeInstanceOf(GameSeed);
      expect(result!.playerId).toBe('player-1');
    });

    it('should return null when no active seed exists', async () => {
      mockRepositoryTx.findFirst.mockResolvedValue(null);

      const result = await repository.findActiveSeed('player-1', 'merchant-1');

      expect(result).toBeNull();
    });

    it('should use null for merchantId when not provided', async () => {
      mockRepositoryTx.findFirst.mockResolvedValue(dbEntity);

      await repository.findActiveSeed('player-1');

      expect(mockRepositoryTx.findFirst).toHaveBeenCalledWith({
        where: {
          player_id: 'player-1',
          merchant_id: null,
          is_active: true,
        },
      });
    });
  });

  describe('updateClientSeed', () => {
    it('should update client seed and return mapped DTO', async () => {
      const updatedEntity = { ...dbEntity, client_seed: 'new-seed' };
      mockRepositoryTx.update.mockResolvedValue(updatedEntity);

      const result = await repository.updateClientSeed('seed-1', 'new-seed');

      expect(mockRepositoryTx.update).toHaveBeenCalledWith({
        where: { id: 'seed-1' },
        data: { client_seed: 'new-seed' },
      });
      expect(result).toBeInstanceOf(GameSeed);
      expect(result.clientSeed).toBe('new-seed');
    });
  });

  describe('incrementNonce', () => {
    it('should increment nonce by 1 by default and return mapped DTO', async () => {
      const updatedEntity = { ...dbEntity, nonce: 1 };
      mockRepositoryTx.update.mockResolvedValue(updatedEntity);

      const result = await repository.incrementNonce('seed-1');

      expect(mockRepositoryTx.update).toHaveBeenCalledWith({
        where: { id: 'seed-1' },
        data: { nonce: { increment: 1 } },
      });
      expect(result).toBeInstanceOf(GameSeed);
      expect(result.nonce).toBe(1);
    });

    it('should increment nonce by specified count', async () => {
      const updatedEntity = { ...dbEntity, nonce: 3 };
      mockRepositoryTx.update.mockResolvedValue(updatedEntity);

      const result = await repository.incrementNonce('seed-1', 3);

      expect(mockRepositoryTx.update).toHaveBeenCalledWith({
        where: { id: 'seed-1' },
        data: { nonce: { increment: 3 } },
      });
      expect(result).toBeInstanceOf(GameSeed);
      expect(result.nonce).toBe(3);
    });
  });

  describe('deactivateAndReveal', () => {
    it('should deactivate seed and set revealed_at', async () => {
      const now = new Date();
      const revealedEntity = {
        ...dbEntity,
        is_active: false,
        revealed_at: now,
      };
      mockRepositoryTx.update.mockResolvedValue(revealedEntity);

      const result = await repository.deactivateAndReveal('seed-1');

      expect(mockRepositoryTx.update).toHaveBeenCalledWith({
        where: { id: 'seed-1' },
        data: {
          is_active: false,
          revealed_at: expect.any(Date),
        },
      });
      expect(result).toBeInstanceOf(GameSeed);
      expect(result.isActive).toBe(false);
      expect(result.revealedAt).toEqual(now);
    });
  });
});
