import { Currency } from '@wtfstudios/common';

import { GameRoundStatus } from '../enums/game-round.enum';

export class GameRound {
  private readonly _gameRoundId!: string;
  private readonly _currency: Currency;
  private readonly _gameId: string;
  private readonly _merchantId: string;
  private readonly _playerId: string;
  private readonly _sessionId: string;
  private readonly _status: GameRoundStatus = GameRoundStatus.INITIALIZED;
  private readonly _betAmount: number = 0;
  private readonly _winAmount: number = 0;
  private readonly _isRoundClosed: boolean = false;

  constructor({
    gameRoundId,
    currency,
    gameId,
    merchantId,
    playerId,
    sessionId,
    status,
    betAmount,
    winAmount,
    isRoundClosed,
  }: {
    gameRoundId?: string;
    currency: Currency;
    gameId: string;
    merchantId: string;
    playerId: string;
    sessionId: string;
    status?: GameRoundStatus;
    betAmount?: number;
    winAmount?: number;
    isRoundClosed?: boolean;
  }) {
    if (gameRoundId) {
      this._gameRoundId = gameRoundId;
    }
    this._currency = currency;
    this._gameId = gameId;
    this._merchantId = merchantId;
    this._playerId = playerId;
    this._sessionId = sessionId;
    if (status) {
      this._status = status;
    }
    if (betAmount) {
      this._betAmount = betAmount;
    }
    if (winAmount) {
      this._winAmount = winAmount;
    }
    if (isRoundClosed !== undefined) {
      this._isRoundClosed = isRoundClosed;
    }
  }

  get gameRoundId(): string {
    return this._gameRoundId;
  }

  get currency(): Currency {
    return this._currency;
  }

  get gameId(): string {
    return this._gameId;
  }

  get merchantId(): string {
    return this._merchantId;
  }

  get playerId(): string {
    return this._playerId;
  }

  get sessionId(): string {
    return this._sessionId;
  }

  get status(): GameRoundStatus {
    return this._status;
  }

  get betAmount(): number {
    return this._betAmount;
  }

  get winAmount(): number {
    return this._winAmount;
  }

  get isRoundClosed(): boolean {
    return this._isRoundClosed;
  }
}
