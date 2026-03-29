import { Currency, RiskLevelBetLimits } from '@wtfstudios/common';

export class Game {
  private readonly _gameId!: string;
  private readonly _name: string;
  private readonly _image: string;
  private readonly _type: string;
  private readonly _isEncrypted: boolean;
  private readonly _url?: string;
  private readonly _currencies: Currency[];

  private readonly _minBet: number;
  private readonly _maxBet: number;
  private readonly _betLimits?: RiskLevelBetLimits;
  private readonly _eventTypes: string[];

  constructor({
    gameId,
    name,
    image,
    type,
    isEncrypted,
    url,
    currencies,
    minBet,
    maxBet,
    betLimits,
    eventTypes,
  }: {
    gameId?: string;
    name: string;
    image: string;
    type: string;
    isEncrypted?: boolean;
    url?: string;
    currencies?: Currency[];
    minBet: number;
    maxBet: number;
    betLimits?: RiskLevelBetLimits;
    eventTypes?: string[];
  }) {
    if (gameId) {
      this._gameId = gameId;
    }
    this._name = name;
    this._image = image;
    this._type = type;
    this._isEncrypted = isEncrypted || false;
    this._url = url;
    this._currencies = currencies || [];

    this._minBet = minBet;
    this._maxBet = maxBet;
    this._betLimits = betLimits;
    this._eventTypes = eventTypes || [];
  }

  get gameId(): string {
    return this._gameId;
  }

  get name(): string {
    return this._name;
  }

  get image(): string {
    return this._image;
  }

  get type(): string {
    return this._type;
  }

  get isEncrypted(): boolean {
    return this._isEncrypted;
  }

  get url(): string | undefined {
    return this._url;
  }

  get currencies(): Currency[] {
    return this._currencies;
  }

  get minBet(): number {
    return this._minBet;
  }

  get maxBet(): number {
    return this._maxBet;
  }

  get betLimits(): RiskLevelBetLimits | undefined {
    return this._betLimits;
  }

  get eventTypes(): string[] {
    return this._eventTypes;
  }
}
