import { IEventDispatcher } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { ShutdownLevel } from '../enums/shutdown-level.enum';
import { ShutdownInitEvent } from '../events/shutdown-init.event';
import { ShutdownLiftedEvent } from '../events/shutdown-lifted.event';

export class Shutdown {
  private readonly _shutdownId!: string;
  private readonly _level: ShutdownLevel;
  private readonly _gameId?: string;
  private readonly _merchantId?: string;
  private readonly _isActive: boolean;
  private readonly _reason: string;
  // private readonly _initiatedBy: string;
  // private readonly _initiatedAt: Date;
  // private readonly _liftedAt?: Date;
  // private readonly _liftedBy?: string;
  private readonly _metadata?: Record<string, unknown>;

  constructor({
    shutdownId,
    level,
    gameId,
    merchantId,
    isActive,
    reason,
    // initiatedBy,
    // initiatedAt,
    // liftedAt,
    // liftedBy,
    metadata,
  }: {
    shutdownId?: string;
    level: ShutdownLevel;
    gameId?: string;
    merchantId?: string;
    isActive: boolean;
    reason: string;
    // initiatedBy: string;
    // initiatedAt: Date;
    // liftedAt?: Date;
    // liftedBy?: string;
    metadata?: Record<string, unknown>;
  }) {
    if (shutdownId) {
      this._shutdownId = shutdownId;
    }
    this._level = level;
    this._gameId = gameId;
    this._merchantId = merchantId;
    this._isActive = isActive;
    this._reason = reason;
    // this._initiatedBy = initiatedBy;
    // this._initiatedAt = initiatedAt;
    // this._liftedAt = liftedAt;
    // this._liftedBy = liftedBy;
    this._metadata = metadata;
  }

  get shutdownId(): string {
    return this._shutdownId;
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

  // get initiatedBy(): string {
  //   return this._initiatedBy;
  // }
  //
  // get initiatedAt(): Date {
  //   return this._initiatedAt;
  // }
  //
  // get liftedAt(): Date | undefined {
  //   return this._liftedAt;
  // }
  //
  // get liftedBy(): string | undefined {
  //   return this._liftedBy;
  // }

  get metadata(): Record<string, unknown> | undefined {
    return this._metadata;
  }

  initializeShutdown(eventDispatcher: IEventDispatcher) {
    eventDispatcher.register(
      new ShutdownInitEvent(EventType.SHUTDOWN_INITIALIZED, {
        shutdownId: this._shutdownId,
        level: this._level,
        gameId: this._gameId,
        merchantId: this._merchantId,
        reason: this._reason,
      }),
    );
  }

  liftShutdown(eventDispatcher: IEventDispatcher) {
    eventDispatcher.register(
      new ShutdownLiftedEvent(EventType.SHUTDOWN_LIFTED, {
        shutdownId: this._shutdownId,
        level: this._level,
        gameId: this._gameId,
        merchantId: this._merchantId,
        reason: this._reason,
      }),
    );
  }
}
