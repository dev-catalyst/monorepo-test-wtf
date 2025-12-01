export class JackpotPool {
  private readonly _jackpotPoolId: string;
  private readonly _merchantId: string;
  private readonly _gameId: string;
  private readonly _balance: number = 0;
  private readonly _maxValue: number = 0;
  private readonly _reservedValue: number = 0;
  private readonly _seedMultiplier: number = 0;
  private readonly _isActive: boolean = true;

  constructor(params: {
    jackpotPoolId: string;
    merchantId: string;
    gameId: string;
    balance: number;
    maxValue: number;
    reservedValue: number;
    seedMultiplier: number;
    isActive: boolean;
  }) {
    this._jackpotPoolId = params.jackpotPoolId;
    this._merchantId = params.merchantId;
    this._gameId = params.gameId;
    this._balance = params.balance;
    this._maxValue = params.maxValue;
    this._reservedValue = params.reservedValue;
    this._seedMultiplier = params.seedMultiplier;
    this._isActive = params.isActive;
  }

  get jackpotPoolId(): string {
    return this._jackpotPoolId;
  }

  get merchantId(): string {
    return this._merchantId;
  }

  get gameId(): string {
    return this._gameId;
  }

  get balance(): number {
    return this._balance;
  }

  get maxValue(): number {
    return this._maxValue;
  }

  get reservedValue(): number {
    return this._reservedValue;
  }

  get seedMultiplier(): number {
    return this._seedMultiplier;
  }

  get isActive(): boolean {
    return this._isActive;
  }
}
