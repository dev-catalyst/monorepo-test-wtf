import { Currency, Language } from '@wtfstudios/common';
import { GameSession as GameSessionEntity } from '@wtfstudios/db-client-aggregator';

import { GameSession } from '../../domain/entities/game-session.entity';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';
import { GameSessionMapper } from './game-session.mapper';

describe('GameSessionMapper', () => {
  describe('toDto', () => {
    it('maps a database entity to a domain GameSession', () => {
      const entity: GameSessionEntity = {
        id: 'session-1',
        merchant_id: 'merchant-1',
        game_id: 'game-1',
        player_id: 'player-1',
        currency: 'USD',
        external_session_id: 'ext-session-1',
        return_url: 'https://example.com/return',
        language: 'EN',
        is_demo: false,
        status: 'INITIATED',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const session = GameSessionMapper.toDto(entity);

      expect(session).toBeInstanceOf(GameSession);
      expect(session.gameSessionId).toBe('session-1');
      expect(session.merchantId).toBe('merchant-1');
      expect(session.gameId).toBe('game-1');
      expect(session.playerId).toBe('player-1');
      expect(session.currency).toBe(Currency.USD);
      expect(session.externalSessionId).toBe('ext-session-1');
      expect(session.returnUrl).toBe('https://example.com/return');
      expect(session.language).toBe(Language.EN);
      expect(session.isDemo).toBe(false);
      expect(session.status).toBe(GameSessionStatus.INITIATED);
    });
  });

  describe('toWhereEntity', () => {
    it('maps all provided fields', () => {
      const session = new GameSession({
        gameSessionId: 'session-1',
        merchantId: 'merchant-1',
        gameId: 'game-1',
        playerId: 'player-1',
        currency: Currency.USD,
        externalSessionId: 'ext-session-1',
        returnUrl: 'https://example.com/return',
        language: Language.EN,
        isDemo: false,
        status: GameSessionStatus.INITIATED,
      });

      const where = GameSessionMapper.toWhereEntity(session);

      expect(where).toEqual({
        id: 'session-1',
        merchant_id: 'merchant-1',
        game_id: 'game-1',
        player_id: 'player-1',
        currency: 'USD',
        session_id: 'ext-session-1',
        return_url: 'https://example.com/return',
        language: 'EN',
        is_demo: false,
        status: 'INITIATED',
      });
    });

    it('omits undefined fields', () => {
      const partial: Partial<GameSession> = {
        gameSessionId: 'session-1',
      } as Partial<GameSession>;

      const where = GameSessionMapper.toWhereEntity(partial);

      expect(where).toEqual({ id: 'session-1' });
    });

    it('returns empty object when no fields provided', () => {
      const where = GameSessionMapper.toWhereEntity({});

      expect(where).toEqual({});
    });

    it('includes isDemo when explicitly false', () => {
      const partial: Partial<GameSession> = {
        isDemo: false,
      } as Partial<GameSession>;

      const where = GameSessionMapper.toWhereEntity(partial);

      expect(where).toEqual({ is_demo: false });
    });
  });

  describe('toCreateEntity', () => {
    it('maps a domain GameSession to a Prisma create input', () => {
      const session = new GameSession({
        merchantId: 'merchant-1',
        gameId: 'game-1',
        playerId: 'player-1',
        currency: Currency.EUR,
        externalSessionId: 'ext-session-1',
        returnUrl: 'https://example.com/return',
        language: Language.EN,
        isDemo: true,
        status: GameSessionStatus.INITIATED,
      });

      const createInput = GameSessionMapper.toCreateEntity(session);

      expect(createInput).toEqual({
        merchant: { connect: { id: 'merchant-1' } },
        game: { connect: { id: 'game-1' } },
        player_id: 'player-1',
        currency: 'EUR',
        external_session_id: 'ext-session-1',
        return_url: 'https://example.com/return',
        language: 'EN',
        is_demo: true,
        status: 'INITIATED',
      });
    });
  });
});
