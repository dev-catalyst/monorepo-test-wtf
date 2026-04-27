import { Currency } from '@wtfstudios/common';
import { GameRoundStatus } from '@wtfstudios/game-client';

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
  private readonly _currentStep: number = 0;
  private readonly _eventType: string | null = null;
  private readonly _riskLevel: string | null = null;
  private readonly _seedId: string | null = null;
  private readonly _seedNonce: number | null = null;
  private readonly _resultHash: string | null = null;
  private readonly _createdAt: Date | null = null;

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
    currentStep,
    eventType,
    riskLevel,
    seedId,
    seedNonce,
    resultHash,
    createdAt,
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
    currentStep?: number;
    eventType?: string | null;
    riskLevel?: string | null;
    seedId?: string | null;
    seedNonce?: number | null;
    resultHash?: string | null;
    createdAt?: Date | null;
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
    if (currentStep !== undefined) {
      this._currentStep = currentStep;
    }
    if (eventType !== undefined) {
      this._eventType = eventType;
    }
    if (riskLevel !== undefined) {
      this._riskLevel = riskLevel;
    }
    if (seedId !== undefined) {
      this._seedId = seedId;
    }
    if (seedNonce !== undefined) {
      this._seedNonce = seedNonce;
    }
    if (resultHash !== undefined) {
      this._resultHash = resultHash;
    }
    if (createdAt !== undefined) {
      this._createdAt = createdAt;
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

  get currentStep(): number {
    return this._currentStep;
  }

  get eventType(): string | null {
    return this._eventType;
  }

  get riskLevel(): string | null {
    return this._riskLevel;
  }

  get seedId(): string | null {
    return this._seedId;
  }

  get seedNonce(): number | null {
    return this._seedNonce;
  }

  get resultHash(): string | null {
    return this._resultHash;
  }

  get createdAt(): Date | null {
    return this._createdAt;
  }
}
