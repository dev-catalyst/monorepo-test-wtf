import { Currency, Language } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { GameSessionStatus } from '../enums/game-session.enum';
import { GameSessionInitEvent } from '../events/game-session-init.event';
import { GameSessionInvalidatedEvent } from '../events/game-session-invalidated.event';
import { GameSession } from './game-session.entity';

describe('GameSession', () => {
  const baseProps = {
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
  };

  it('creates a session with all properties', () => {
    const session = new GameSession(baseProps);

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

  it('does not assign gameSessionId when not provided', () => {
    const { gameSessionId, ...props } = baseProps;
    const session = new GameSession(props);

    expect(session.gameSessionId).toBeUndefined();
  });

  describe('initializeSession', () => {
    it('registers a GameSessionInitEvent with correct payload', () => {
      const session = new GameSession(baseProps);
      const eventDispatcher = { register: jest.fn() };

      session.initializeSession(eventDispatcher as any);

      expect(eventDispatcher.register).toHaveBeenCalledTimes(1);
      const event = eventDispatcher.register.mock.calls[0][0];
      expect(event).toBeInstanceOf(GameSessionInitEvent);
      expect(event.eventType).toBe(EventType.GAME_SESSION_INITIALIZED);
      expect(event.payload).toEqual({ id: 'session-1' });
    });
  });

  describe('invalidateSession', () => {
    it('registers a GameSessionInvalidatedEvent with correct payload', () => {
      const session = new GameSession(baseProps);
      const eventDispatcher = { register: jest.fn() };

      session.invalidateSession(eventDispatcher as any);

      expect(eventDispatcher.register).toHaveBeenCalledTimes(1);
      const event = eventDispatcher.register.mock.calls[0][0];
      expect(event).toBeInstanceOf(GameSessionInvalidatedEvent);
      expect(event.eventType).toBe(EventType.GAME_SESSION_INVALIDATED);
      expect(event.payload).toEqual({ id: 'session-1' });
    });
  });
});
