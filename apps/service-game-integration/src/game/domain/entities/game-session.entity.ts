import { Currency } from '../../../common/domain/enums/currency.enum';
import { Language } from '../../../common/domain/enums/language.enum';
import { IEventDispatcher } from '../../../common/domain/event-dispatcher.interface';
import { EventType } from '../../../common/domain/event.interface';
import { GameSessionStatus } from '../enums/game-session.enum';
import { GameSessionInitEvent } from '../events/game-session-init.event';

export class GameSession {
  private readonly _id: string;
  private readonly _merchant_id: string;
  private readonly _game_id: string;
  private readonly _player_id: string;
  private readonly _currency: Currency;
  private readonly _session_id: string;
  private readonly _return_url: string;
  private readonly _language: Language;
  private readonly _is_demo: boolean;
  private readonly _status: GameSessionStatus;

  constructor(
    id: string,
    merchant_id: string,
    game_id: string,
    player_id: string,
    currency: Currency,
    session_id: string,
    return_url: string,
    language: Language,
    is_demo: boolean,
    status: GameSessionStatus = GameSessionStatus.INITIATED,
  ) {
    this._id = id;
    this._merchant_id = merchant_id;
    this._game_id = game_id;
    this._player_id = player_id;
    this._currency = currency;
    this._session_id = session_id;
    this._return_url = return_url;
    this._language = language;
    this._is_demo = is_demo;
    this._status = status;
  }

  get id(): string {
    return this._id;
  }

  get merchant_id(): string {
    return this._merchant_id;
  }

  get game_id(): string {
    return this._game_id;
  }

  get player_id(): string {
    return this._player_id;
  }

  get currency(): Currency {
    return this._currency;
  }

  get session_id(): string {
    return this._session_id;
  }

  get return_url(): string {
    return this._return_url;
  }

  get language(): Language {
    return this._language;
  }

  get is_demo(): boolean {
    return this._is_demo;
  }

  get status(): GameSessionStatus {
    return this._status;
  }

  initializeSession(eventDispatcher: IEventDispatcher) {
    eventDispatcher.register(
      new GameSessionInitEvent(
        `${EventType.GAME_SESSION_INITIALIZED}:${this._id}`,
        { id: this._id },
      ),
    );
  }
}
