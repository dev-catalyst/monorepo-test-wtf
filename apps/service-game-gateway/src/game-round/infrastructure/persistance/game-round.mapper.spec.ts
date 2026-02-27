import { Decimal } from '@prisma/client/runtime/library';

import { GameRound } from '../../domain/entities/game-round.entity';
import { GameRoundStatus } from '../../domain/enums/game-round.enum';
import { GameRoundMapper } from './game-round.mapper';

describe('GameRoundMapper', () => {
  describe('toDto', () => {
    it('should map DB entity with seed fields to domain entity', () => {
      const dbEntity = {
        id: 'round-1',
        currency: 'USD',
        game_id: 'game-1',
        merchant_id: 'merchant-1',
        player_id: 'player-1',
        session_id: 'session-1',
        status: 'WAGERED',
        bet_amount: new Decimal(50),
        win_amount: new Decimal(75),
        is_round_closed: true,
        seed_id: 'seed-1',
        seed_nonce: 5,
        result_hash: 'hash-abc',
      };

      const result = GameRoundMapper.toDto(dbEntity as any);

      expect(result.gameRoundId).toBe('round-1');
      expect(result.seedId).toBe('seed-1');
      expect(result.seedNonce).toBe(5);
      expect(result.resultHash).toBe('hash-abc');
    });

    it('should map null seed fields correctly', () => {
      const dbEntity = {
        id: 'round-1',
        currency: 'USD',
        game_id: 'game-1',
        merchant_id: 'merchant-1',
        player_id: 'player-1',
        session_id: 'session-1',
        status: 'WAGERED',
        bet_amount: new Decimal(50),
        win_amount: new Decimal(0),
        is_round_closed: false,
        seed_id: null,
        seed_nonce: null,
        result_hash: null,
      };

      const result = GameRoundMapper.toDto(dbEntity as any);

      expect(result.seedId).toBeNull();
      expect(result.seedNonce).toBeNull();
      expect(result.resultHash).toBeNull();
    });
  });

  describe('toWhereEntity', () => {
    it('should map seedId to seed_id in where clause', () => {
      const dto = new GameRound({
        gameRoundId: 'round-1',
        currency: 'USD' as any,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        playerId: 'player-1',
        sessionId: 'session-1',
        seedId: 'seed-1',
      });

      const result = GameRoundMapper.toWhereEntity(dto);

      expect(result).toHaveProperty('seed_id', 'seed-1');
    });

    it('should not include seed_id when seedId is null', () => {
      const dto = new GameRound({
        currency: 'USD' as any,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        playerId: 'player-1',
        sessionId: 'session-1',
      });

      const result = GameRoundMapper.toWhereEntity(dto);

      expect(result).not.toHaveProperty('seed_id');
    });
  });

  describe('toCreateEntity', () => {
    it('should map seed fields with Prisma connect syntax', () => {
      const dto = new GameRound({
        gameRoundId: 'round-1',
        currency: 'USD' as any,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        playerId: 'player-1',
        sessionId: 'session-1',
        status: GameRoundStatus.WAGERED,
        betAmount: 50,
        winAmount: 75,
        isRoundClosed: true,
        seedId: 'seed-1',
        seedNonce: 5,
        resultHash: 'hash-abc',
      });

      const result = GameRoundMapper.toCreateEntity(dto);

      expect(result).toHaveProperty('seed', { connect: { id: 'seed-1' } });
      expect(result).toHaveProperty('seed_nonce', 5);
      expect(result).toHaveProperty('result_hash', 'hash-abc');
    });

    it('should not include seed fields when they are null/undefined', () => {
      const dto = new GameRound({
        gameRoundId: 'round-1',
        currency: 'USD' as any,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        playerId: 'player-1',
        sessionId: 'session-1',
        betAmount: 50,
        winAmount: 0,
        isRoundClosed: false,
      });

      const result = GameRoundMapper.toCreateEntity(dto);

      expect(result).not.toHaveProperty('seed');
      expect(result).not.toHaveProperty('seed_nonce');
      expect(result).not.toHaveProperty('result_hash');
    });
  });

  describe('toUpdateEntity', () => {
    it('should map seed fields with Prisma connect syntax', () => {
      const dto = new GameRound({
        currency: 'USD' as any,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        playerId: 'player-1',
        sessionId: 'session-1',
        seedId: 'seed-1',
        seedNonce: 3,
        resultHash: 'hash-xyz',
      });

      const result = GameRoundMapper.toUpdateEntity(dto);

      expect(result).toHaveProperty('seed', { connect: { id: 'seed-1' } });
      expect(result).toHaveProperty('seed_nonce', 3);
      expect(result).toHaveProperty('result_hash', 'hash-xyz');
    });

    it('should not include seed fields when they are null/undefined', () => {
      const dto = new GameRound({
        currency: 'USD' as any,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        playerId: 'player-1',
        sessionId: 'session-1',
      });

      const result = GameRoundMapper.toUpdateEntity(dto);

      expect(result).not.toHaveProperty('seed');
      expect(result).not.toHaveProperty('seed_nonce');
      expect(result).not.toHaveProperty('result_hash');
    });
  });
});
