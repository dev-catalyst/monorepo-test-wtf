export class PrizePool {
  private readonly _prizePoolId: string;
  private readonly _merchantId: string;
  private readonly _gameId: string;
  private readonly _balance: number = 0;
  private readonly _isActive: boolean = true;

  constructor(params: {
    prizePoolId: string;
    merchantId: string;
    gameId: string;
    balance?: number;
    isActive?: boolean;
  }) {
    this._prizePoolId = params.prizePoolId;
    this._merchantId = params.merchantId;
    this._gameId = params.gameId;
    this._balance = params.balance ?? 0;
    this._isActive = params.isActive ?? true;
  }

  get prizePoolId(): string {
    return this._prizePoolId;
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

  get isActive(): boolean {
    return this._isActive;
  }
}
