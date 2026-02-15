import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';

import { EmergencyShutdownException } from '@wtfstudios/common';

import { ShutdownCacheService } from '../../../shutdown/infrastructure/services/shutdown-cache.service';
import { ServiceToken } from '../../di-tokens';

@Injectable()
export class ShutdownGuard implements CanActivate {
  constructor(
    @Inject(ServiceToken.SHUTDOWN_CACHE)
    private readonly _shutdownCacheService: ShutdownCacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Extract action from request body
    const action = request.body?.action;

    // Normalize action to uppercase if it's a string for case-insensitive comparison
    const normalizedAction =
      typeof action === 'string' ? action.toUpperCase() : null;

    // Allow all non-BET actions (WIN, REFUND, BALANCE, etc.) and requests without action
    if (!normalizedAction || normalizedAction !== 'BET') {
      return true;
    }

    // For BET actions, check shutdown status
    // Extract gameId from multiple sources (priority order)
    const rawGameId =
      request.body?.game_id ||
      request.body?.id ||
      request.params?.gameId ||
      request.query?.game_id;
    const gameId = typeof rawGameId === 'string' ? rawGameId : undefined;

    // Extract merchantId from multiple sources
    const rawMerchantId =
      request.merchant?.merchantId || request.headers?.['x-merchant-id'];
    const merchantId =
      typeof rawMerchantId === 'string' ? rawMerchantId : undefined;

    // Always check shutdown status for BET actions, even with partial context
    // This ensures SYSTEM-level shutdowns are enforced even without game/merchant info
    const status = await this._shutdownCacheService.isShutdown(
      gameId,
      merchantId,
    );

    if (status.isShutdown) {
      throw new EmergencyShutdownException(
        status.level || 'UNKNOWN',
        status.reason,
      );
    }

    return true;
  }
}
