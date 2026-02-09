import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';

import { Request } from 'express';

import { EmergencyShutdownException } from '@wtfstudios/common';

import type { IShutdownCacheService } from '../../../shutdown/application/boundaries/shutdown-cache-service.interface';
import { TransactionAction } from '../../../transaction/domain/enums/transaction-action.enum';
import { ServiceToken } from '../../di-tokens';

// Actions allowed during shutdown (to complete rounds)
const ALLOWED_ACTIONS_DURING_SHUTDOWN = [
  TransactionAction.WIN,
  TransactionAction.REFUND,
  TransactionAction.BALANCE,
] as const;

@Injectable()
export class ShutdownGuard implements CanActivate {
  constructor(
    @Inject(ServiceToken.SHUTDOWN_CACHE)
    private readonly _shutdownCacheService: IShutdownCacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request: Request = context.switchToHttp().getRequest();

    // Check action type - allow WIN, REFUND, BALANCE during shutdown
    const action = (request.body as Record<string, unknown>)?.action;

    if (typeof action === 'string') {
      const normalizedAction = String(action).toUpperCase();
      if (
        (ALLOWED_ACTIONS_DURING_SHUTDOWN as readonly string[]).includes(
          normalizedAction,
        )
      ) {
        return true;
      }
    }

    // Extract game and merchant IDs from request
    const gameId = this.extractGameId(request);
    const merchantId = this.extractMerchantId(request);

    // Check shutdown status from cache (always checks SYSTEM level,
    // plus GAME/MERCHANT/GAME_MERCHANT when IDs are available)
    const shutdownStatus = await this._shutdownCacheService.isShutdown(
      gameId,
      merchantId,
    );

    if (shutdownStatus.isShutdown) {
      throw new EmergencyShutdownException(
        shutdownStatus.level || 'UNKNOWN',
        shutdownStatus.reason,
      );
    }

    return true;
  }

  private extractGameId(request: Request): string | undefined {
    const body = request.body as Record<string, unknown>;
    const params = request.params as Record<string, unknown>;
    const query = request.query as Record<string, unknown>;

    const value = body?.game_id ?? body?.id ?? params?.gameId ?? query?.game_id;
    return typeof value === 'string' ? value : undefined;
  }

  private extractMerchantId(request: Request): string | undefined {
    // MerchantGuard sets request.merchant (Merchant entity with merchantId getter)
    const req = request as unknown as { merchant?: { merchantId: string } };
    if (req.merchant?.merchantId) {
      return req.merchant.merchantId;
    }

    // Fallback to header (e.g. transaction endpoint)
    const header = request.headers['x-merchant-id'];
    return typeof header === 'string' ? header : undefined;
  }
}
