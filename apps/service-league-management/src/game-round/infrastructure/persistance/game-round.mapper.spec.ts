import { GameRound } from '../../domain/entities/game-round.entity';
import { GameRoundStatus } from '../../domain/enums/game-round.enum';
import { GameRoundMapper } from './game-round.mapper';

describe('GameRoundMapper', () => {
  const dbEntity = {
    id: 'round-1',
    game_id: 'game-1',
    merchant_id: 'merchant-1',
    session_id: 'session-1',
    player_id: 'player-1',
    status: 'CREATED',
    bet_amount: { toNumber: () => 100 },
    win_amount: { toNumber: () => 0 },
    prize_pool_seed: { toNumber: () => 10 },
    jackpot_pool_seed: { toNumber: () => 5 },
    jackpot_amount: { toNumber: () => 0 },
    seed_id: 'seed-1',
    server_seed: 'server-seed-hex',
    server_seed_hash: 'hash-of-server-seed',
    client_seed: 'my-client-seed',
    nonce: 1,
    result_hash: 'result-hash-hex',
    result_meta: { gameDifficulty: { finishPosition: 1 } },
  };

  describe('toDto', () => {
    it('should map DB entity to domain entity with seed fields', () => {
      const result = GameRoundMapper.toDto(dbEntity as any);

      expect(result).toBeInstanceOf(GameRound);
      expect(result.gameRoundId).toBe('round-1');
      expect(result.seedId).toBe('seed-1');
      expect(result.serverSeed).toBe('server-seed-hex');
      expect(result.serverSeedHash).toBe('hash-of-server-seed');
      expect(result.clientSeed).toBe('my-client-seed');
      expect(result.nonce).toBe(1);
      expect(result.resultHash).toBe('result-hash-hex');
    });

    it('should handle null seed fields', () => {
      const entityWithNulls = {
        ...dbEntity,
        seed_id: null,
        server_seed: null,
        server_seed_hash: null,
        client_seed: null,
        nonce: null,
        result_hash: null,
      };

      const result = GameRoundMapper.toDto(entityWithNulls as any);

      expect(result.seedId).toBeUndefined();
      expect(result.serverSeed).toBeUndefined();
      expect(result.serverSeedHash).toBeUndefined();
      expect(result.clientSeed).toBeUndefined();
      expect(result.nonce).toBeUndefined();
      expect(result.resultHash).toBeUndefined();
    });
  });

  describe('toCreateEntity', () => {
    it('should map domain entity to Prisma create input with seed fields', () => {
      const gameRound = new GameRound({
        gameRoundId: 'round-1',
        gameId: 'game-1',
        merchantId: 'merchant-1',
        sessionId: 'session-1',
        playerId: 'player-1',
        betAmount: 100,
        prizePoolSeed: 10,
        jackpotPoolSeed: 5,
        seedId: 'seed-1',
        serverSeed: 'server-seed-hex',
        serverSeedHash: 'hash-of-server-seed',
        clientSeed: 'my-client-seed',
        nonce: 1,
        resultHash: 'result-hash-hex',
        gameDifficulty: { finishPosition: 1 },
      });

      const result = GameRoundMapper.toCreateEntity(gameRound);

      expect(result.seed_id).toBe('seed-1');
      expect(result.server_seed).toBe('server-seed-hex');
      expect(result.server_seed_hash).toBe('hash-of-server-seed');
      expect(result.client_seed).toBe('my-client-seed');
      expect(result.nonce).toBe(1);
      expect(result.result_hash).toBe('result-hash-hex');
    });
  });

  describe('toWhereEntity', () => {
    it('should include seed fields in where clause when provided', () => {
      const dto: Partial<GameRound> = {
        seedId: 'seed-1',
        serverSeed: 'server-seed-hex',
        resultHash: 'result-hash-hex',
      } as any;

      // Access private fields through the object shape
      const gameRound = new GameRound({
        gameRoundId: 'round-1',
        gameId: 'game-1',
        merchantId: 'merchant-1',
        sessionId: 'session-1',
        playerId: 'player-1',
        betAmount: 100,
        seedId: 'seed-1',
        resultHash: 'result-hash-hex',
      });

      const result = GameRoundMapper.toWhereEntity(gameRound);

      expect(result.seed_id).toBe('seed-1');
      expect(result.result_hash).toBe('result-hash-hex');
    });
  });
});
