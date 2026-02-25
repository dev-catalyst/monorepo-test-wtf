import { GameSessionActivityType } from '../enums/game-session-activity.enum';

export class GameSessionActivity {
  private readonly _gameSessionActivityId!: string;
  private readonly _sessionId: string;
  private readonly _activity: GameSessionActivityType;
  private readonly _details?: Record<string, unknown>;
  private readonly _ipAddress?: string;
  private readonly _userAgent?: string;

  constructor({
    gameSessionActivityId,
    sessionId,
    activity,
    details,
    ipAddress,
    userAgent,
  }: {
    gameSessionActivityId?: string;
    sessionId: string;
    activity: GameSessionActivityType;
    details?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
  }) {
    if (gameSessionActivityId) {
      this._gameSessionActivityId = gameSessionActivityId;
    }
    this._sessionId = sessionId;
    this._activity = activity;
    this._details = details;
    this._ipAddress = ipAddress;
    this._userAgent = userAgent;
  }

  get gameSessionActivityId(): string {
    return this._gameSessionActivityId;
  }

  get sessionId(): string {
    return this._sessionId;
  }

  get activity(): GameSessionActivityType {
    return this._activity;
  }

  get details(): Record<string, unknown> | undefined {
    return this._details;
  }

  get ipAddress(): string | undefined {
    return this._ipAddress;
  }

  get userAgent(): string | undefined {
    return this._userAgent;
  }
}
