import { ShutdownLevel } from '../enums/shutdown-level.enum';

export class ShutdownState {
  private readonly _id: string;
  private readonly _level: ShutdownLevel;
  private readonly _gameId?: string;
  private readonly _merchantId?: string;
  private readonly _isActive: boolean;
  private readonly _reason: string;
  private readonly _initiatedBy: string;
  private readonly _initiatedAt: Date;
  private readonly _liftedAt?: Date;
  private readonly _liftedBy?: string;
  private readonly _metadata?: Record<string, unknown>;

  constructor({
    id,
    level,
    gameId,
    merchantId,
    isActive,
    reason,
    initiatedBy,
    initiatedAt,
    liftedAt,
    liftedBy,
    metadata,
  }: {
    id: string;
    level: ShutdownLevel;
    gameId?: string;
    merchantId?: string;
    isActive: boolean;
    reason: string;
    initiatedBy: string;
    initiatedAt: Date;
    liftedAt?: Date;
    liftedBy?: string;
    metadata?: Record<string, unknown>;
  }) {
    this._id = id;
    this._level = level;
    this._gameId = gameId;
    this._merchantId = merchantId;
    this._isActive = isActive;
    this._reason = reason;
    this._initiatedBy = initiatedBy;
    this._initiatedAt = initiatedAt;
    this._liftedAt = liftedAt;
    this._liftedBy = liftedBy;
    this._metadata = metadata;
  }

  get id(): string {
    return this._id;
  }

  get level(): ShutdownLevel {
    return this._level;
  }

  get gameId(): string | undefined {
    return this._gameId;
  }

  get merchantId(): string | undefined {
    return this._merchantId;
  }

  get isActive(): boolean {
    return this._isActive;
  }

  get reason(): string {
    return this._reason;
  }

  get initiatedBy(): string {
    return this._initiatedBy;
  }

  get initiatedAt(): Date {
    return this._initiatedAt;
  }

  get liftedAt(): Date | undefined {
    return this._liftedAt;
  }

  get liftedBy(): string | undefined {
    return this._liftedBy;
  }

  get metadata(): Record<string, unknown> | undefined {
    return this._metadata;
  }
}
