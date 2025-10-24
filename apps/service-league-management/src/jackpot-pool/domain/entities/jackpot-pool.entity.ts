export class JackpotPool {
  private readonly _id: string;
  private readonly _merchantId: string;
  private readonly _gameId: string;
  private readonly _jackpotValue: number;
  private readonly _currencyCode: string;
  private readonly _seedMultiplier: number;

  constructor(params: {
    id: string;
    merchantId: string;
    gameId: string;
    jackpotValue: number;
    currencyCode: string;
    seedMultiplier: number;
  }) {
    this._id = params.id;
    this._merchantId = params.merchantId;
    this._gameId = params.gameId;
    this._jackpotValue = params.jackpotValue;
    this._currencyCode = params.currencyCode;
    this._seedMultiplier = params.seedMultiplier;
  }

  get id(): string {
    return this._id;
  }

  get merchantId(): string {
    return this._merchantId;
  }

  get gameId(): string {
    return this._gameId;
  }

  get jackpotValue(): number {
    return this._jackpotValue;
  }

  get currencyCode(): string {
    return this._currencyCode;
  }

  get seedMultiplier(): number {
    return this._seedMultiplier;
  }
}
