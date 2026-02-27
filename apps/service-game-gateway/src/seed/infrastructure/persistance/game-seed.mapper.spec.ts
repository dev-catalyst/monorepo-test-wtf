import { GameSeed } from '../../domain/entities/game-seed.entity';
import { GameSeedMapper } from './game-seed.mapper';

describe('GameSeedMapper', () => {
  const dbEntity = {
    id: 'seed-1',
    player_id: 'player-1',
    merchant_id: 'merchant-1',
    server_seed: 'server-seed-hex',
    server_seed_hash: 'hash-of-server-seed',
    client_seed: 'my-client-seed',
    nonce: 3,
    is_active: true,
    revealed_at: null,
    created_at: new Date('2026-01-01'),
    updated_at: new Date('2026-01-01'),
  };

  describe('toDto', () => {
    it('should map DB entity to domain entity', () => {
      const result = GameSeedMapper.toDto(dbEntity as any);

      expect(result).toBeInstanceOf(GameSeed);
      expect(result.id).toBe('seed-1');
      expect(result.playerId).toBe('player-1');
      expect(result.merchantId).toBe('merchant-1');
      expect(result.serverSeed).toBe('server-seed-hex');
      expect(result.serverSeedHash).toBe('hash-of-server-seed');
      expect(result.clientSeed).toBe('my-client-seed');
      expect(result.nonce).toBe(3);
      expect(result.isActive).toBe(true);
      expect(result.revealedAt).toBeNull();
      expect(result.createdAt).toEqual(new Date('2026-01-01'));
    });

    it('should map revealed seed correctly', () => {
      const revealedAt = new Date('2026-02-01');
      const revealed = {
        ...dbEntity,
        is_active: false,
        revealed_at: revealedAt,
      };

      const result = GameSeedMapper.toDto(revealed as any);

      expect(result.isActive).toBe(false);
      expect(result.revealedAt).toEqual(revealedAt);
    });
  });

  describe('toCreateEntity', () => {
    it('should map domain entity to Prisma create input', () => {
      const seed = new GameSeed({
        id: 'seed-1',
        playerId: 'player-1',
        merchantId: 'merchant-1',
        serverSeed: 'server-seed-hex',
        serverSeedHash: 'hash-of-server-seed',
        clientSeed: 'my-client-seed',
        nonce: 0,
        isActive: true,
      });

      const result = GameSeedMapper.toCreateEntity(seed);

      expect(result).toEqual({
        id: 'seed-1',
        player_id: 'player-1',
        merchant_id: 'merchant-1',
        server_seed: 'server-seed-hex',
        server_seed_hash: 'hash-of-server-seed',
        client_seed: 'my-client-seed',
        nonce: 0,
        is_active: true,
      });
    });

    it('should omit id when not provided', () => {
      const seed = new GameSeed({
        playerId: 'player-1',
        serverSeed: 'server-seed-hex',
        serverSeedHash: 'hash-of-server-seed',
        clientSeed: 'my-client-seed',
      });

      const result = GameSeedMapper.toCreateEntity(seed);

      expect(result.id).toBeUndefined();
    });
  });
});
