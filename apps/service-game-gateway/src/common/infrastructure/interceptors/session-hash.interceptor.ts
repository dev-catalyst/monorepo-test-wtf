import {
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';

import { Observable } from 'rxjs';

import {
  ApiErrorCode,
  BusinessLogicException,
  SecurityService,
} from '@wtfstudios/common';

import { ServiceToken } from '../../di-tokens';
import {
  type ISessionContext,
  type SessionParams,
} from '../services/session-context.service';

@Injectable()
export class SessionHashInterceptor implements NestInterceptor {
  constructor(
    private readonly _securityService: SecurityService,
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const hash = request.body?.hash || request.query?.hash;

    if (!hash) {
      throw new BusinessLogicException(
        ApiErrorCode.GAME_SESSION_INVALID,
        'Session hash is required',
        'No session hash provided in request',
      );
    }

    let sessionParams: SessionParams;

    try {
      sessionParams = JSON.parse(this._securityService.decrypt(hash));
    } catch {
      throw new BusinessLogicException(
        ApiErrorCode.GAME_SESSION_INVALID,
        'Invalid or tampered session hash',
        'The provided session hash is invalid or has been tampered with',
      );
    }

    const requiredFields: (keyof SessionParams)[] = [
      'currency',
      'session_id',
      'game_id',
      'player_id',
      'merchant_id',
    ];

    for (const field of requiredFields) {
      if (!sessionParams[field]) {
        throw new BusinessLogicException(
          ApiErrorCode.GAME_SESSION_INVALID,
          'Invalid session data',
          `Missing required field: ${field}`,
        );
      }
    }

    // Store session params in CLS context
    this._sessionContext.setSessionParams(sessionParams);

    return next.handle();
  }
}
