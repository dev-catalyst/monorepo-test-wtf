import { Currency, IEventDispatcher, Language } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { GameSessionStatus } from '../enums/game-session.enum';
import { GameSessionInitEvent } from '../events/game-session-init.event';
import { GameSessionInvalidatedEvent } from '../events/game-session-invalidated.event';

export class GameSession {
  private readonly _gameSessionId!: string;
  private readonly _merchantId: string;
  private readonly _gameId: string;
  private readonly _playerId: string;
  private readonly _currency: Currency;
  private readonly _externalSessionId: string;
  private readonly _returnUrl: string;
  private readonly _language: Language;
  private readonly _isDemo: boolean;
  private readonly _status: GameSessionStatus;

  constructor({
    gameSessionId,
    merchantId,
    gameId,
    playerId,
    currency,
    externalSessionId,
    returnUrl,
    language,
    isDemo,
    status,
  }: {
    gameSessionId?: string;
    merchantId: string;
    gameId: string;
    playerId: string;
    currency: Currency;
    externalSessionId: string;
    returnUrl: string;
    language: Language;
    isDemo: boolean;
    status: GameSessionStatus;
  }) {
    if (gameSessionId) {
      this._gameSessionId = gameSessionId;
    }
    this._merchantId = merchantId;
    this._gameId = gameId;
    this._playerId = playerId;
    this._currency = currency;
    this._externalSessionId = externalSessionId;
    this._returnUrl = returnUrl;
    this._language = language;
    this._isDemo = isDemo;
    this._status = status;
  }

  get gameSessionId(): string {
    return this._gameSessionId;
  }

  get merchantId(): string {
    return this._merchantId;
  }

  get gameId(): string {
    return this._gameId;
  }

  get playerId(): string {
    return this._playerId;
  }

  get currency(): Currency {
    return this._currency;
  }

  get externalSessionId(): string {
    return this._externalSessionId;
  }

  get returnUrl(): string {
    return this._returnUrl;
  }

  get language(): Language {
    return this._language;
  }

  get isDemo(): boolean {
    return this._isDemo;
  }

  get status(): GameSessionStatus {
    return this._status;
  }

  initializeSession(eventDispatcher: IEventDispatcher) {
    eventDispatcher.register(
      new GameSessionInitEvent(EventType.GAME_SESSION_INITIALIZED, {
        id: this._gameSessionId,
      }),
    );
  }

  invalidateSession(eventDispatcher: IEventDispatcher) {
    eventDispatcher.register(
      new GameSessionInvalidatedEvent(EventType.GAME_SESSION_INVALIDATED, {
        id: this._gameSessionId,
      }),
    );
  }
}
