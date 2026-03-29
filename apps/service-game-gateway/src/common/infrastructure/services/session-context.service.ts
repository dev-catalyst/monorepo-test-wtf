import { Injectable } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';

import { Currency, RiskLevelBetLimits } from '@wtfstudios/common';

export interface SessionParams {
  currency: Currency;
  game_id: string;
  player_id: string;
  merchant_id: string;
  session_id: string;
  bet_limits?: RiskLevelBetLimits;
  event_types?: string[];
}

export interface ISessionContext {
  setSessionParams(params: SessionParams): void;
  getSessionParams(): SessionParams;
  readonly currency: Currency;
  readonly gameId: string;
  readonly playerId: string;
  readonly merchantId: string;
  readonly sessionId: string;
  readonly betLimits: RiskLevelBetLimits | null;
  readonly eventTypes: string[];
}

const SESSION_PARAMS_KEY = 'sessionParams';

@Injectable()
export class SessionContext implements ISessionContext {
  constructor(private readonly _cls: ClsService) {}

  setSessionParams(params: SessionParams): void {
    this._cls.set(SESSION_PARAMS_KEY, params);
  }

  getSessionParams(): SessionParams {
    const params = this._cls.get<SessionParams>(SESSION_PARAMS_KEY);

    if (!params) {
      throw new Error(
        'Session params not found in CLS context. Ensure @ValidateSessionHash() decorator is applied to this handler. If it is already applied, this may indicate an issue with the session interceptor or CLS context initialization.',
      );
    }

    return params;
  }

  get currency(): Currency {
    return this.getSessionParams().currency;
  }

  get gameId(): string {
    return this.getSessionParams().game_id;
  }

  get playerId(): string {
    return this.getSessionParams().player_id;
  }

  get merchantId(): string {
    return this.getSessionParams().merchant_id;
  }

  get sessionId(): string {
    return this.getSessionParams().session_id;
  }

  get betLimits(): RiskLevelBetLimits | null {
    return this.getSessionParams().bet_limits ?? null;
  }

  get eventTypes(): string[] {
    return this.getSessionParams().event_types ?? [];
  }
}
