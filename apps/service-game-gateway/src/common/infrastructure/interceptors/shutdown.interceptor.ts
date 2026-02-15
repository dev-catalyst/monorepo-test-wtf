import {
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';

import { Observable } from 'rxjs';

import {
  EmergencyShutdownException,
  type IShutdownStateService,
} from '@wtfstudios/common';

import { ServiceToken } from '../../di-tokens';
import { type ISessionContext } from '../services/session-context.service';

@Injectable()
export class ShutdownInterceptor implements NestInterceptor {
  constructor(
    @Inject(ServiceToken.SHUTDOWN_STATE_SERVICE)
    private readonly _shutdownStateService: IShutdownStateService,
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
  ) {}

  async intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    let gameId: string | undefined;
    let merchantId: string | undefined;

    try {
      ({ gameId, merchantId } = this._sessionContext);
    } catch {
      // Session context not initialized (missing @ValidateSessionHash).
      // Fall through to check system-level shutdown only.
    }

    const result = await this._shutdownStateService.isShutdown(
      gameId,
      merchantId,
    );

    if (result.isShutdown) {
      throw new EmergencyShutdownException(
        result.level || 'UNKNOWN',
        result.reason,
      );
    }

    return next.handle();
  }
}
