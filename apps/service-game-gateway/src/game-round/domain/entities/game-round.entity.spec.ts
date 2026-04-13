import { GameRoundStatus } from '@wtfstudios/game-client';

import { GameRound } from './game-round.entity';

describe('GameRound', () => {
  const baseProps = {
    currency: 'USD' as any,
    gameId: 'game-1',
    merchantId: 'merchant-1',
    playerId: 'player-1',
    sessionId: 'session-1',
  };

  describe('seed fields', () => {
    it('should default seedId, seedNonce, resultHash to null', () => {
      const round = new GameRound(baseProps);

      expect(round.seedId).toBeNull();
      expect(round.seedNonce).toBeNull();
      expect(round.resultHash).toBeNull();
    });

    it('should assign seedId, seedNonce, resultHash when provided', () => {
      const round = new GameRound({
        ...baseProps,
        seedId: 'seed-1',
        seedNonce: 5,
        resultHash: 'hash-abc',
      });

      expect(round.seedId).toBe('seed-1');
      expect(round.seedNonce).toBe(5);
      expect(round.resultHash).toBe('hash-abc');
    });

    it('should accept null values for seed fields', () => {
      const round = new GameRound({
        ...baseProps,
        seedId: null,
        seedNonce: null,
        resultHash: null,
      });

      expect(round.seedId).toBeNull();
      expect(round.seedNonce).toBeNull();
      expect(round.resultHash).toBeNull();
    });

    it('should accept seedNonce of 0', () => {
      const round = new GameRound({
        ...baseProps,
        seedNonce: 0,
      });

      expect(round.seedNonce).toBe(0);
    });
  });

  describe('existing fields', () => {
    it('should set all basic properties', () => {
      const round = new GameRound({
        ...baseProps,
        gameRoundId: 'round-1',
        status: GameRoundStatus.WAGERED,
        betAmount: 50,
        winAmount: 100,
        isRoundClosed: true,
      });

      expect(round.gameRoundId).toBe('round-1');
      expect(round.currency).toBe('USD');
      expect(round.gameId).toBe('game-1');
      expect(round.merchantId).toBe('merchant-1');
      expect(round.playerId).toBe('player-1');
      expect(round.sessionId).toBe('session-1');
      expect(round.status).toBe(GameRoundStatus.WAGERED);
      expect(round.betAmount).toBe(50);
      expect(round.winAmount).toBe(100);
      expect(round.isRoundClosed).toBe(true);
    });

    it('should use default values when optional fields are omitted', () => {
      const round = new GameRound(baseProps);

      expect(round.status).toBe(GameRoundStatus.INITIALIZED);
      expect(round.betAmount).toBe(0);
      expect(round.winAmount).toBe(0);
      expect(round.isRoundClosed).toBe(false);
    });
  });
});
