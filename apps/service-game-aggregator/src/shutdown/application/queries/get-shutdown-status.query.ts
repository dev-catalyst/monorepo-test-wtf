import { Inject, Injectable, Scope } from '@nestjs/common';

import { IsOptional, IsUUID } from 'class-validator';

import { Query } from '../../../common/application/query.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { ShutdownCheckResult } from '../../domain/dtos/shutdown-check-result.dto';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { ShutdownCacheService } from '../../infrastructure/services/shutdown-cache.service';

export class GetShutdownStatusQueryInput {
  @IsOptional()
  @IsUUID()
  gameId?: string;

  @IsOptional()
  @IsUUID()
  merchantId?: string;
}

export class ShutdownStatusItem {
  shutdownId!: string;
  level!: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  isActive!: boolean;
  reason!: string;
}

export type GetShutdownStatusQueryOutput =
  | ShutdownCheckResult
  | { isShutdown: boolean; shutdowns: ShutdownStatusItem[] };

export interface IGetShutdownStatusQuery {
  execute(
    input: GetShutdownStatusQueryInput,
  ): Promise<GetShutdownStatusQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetShutdownStatusQuery
  extends Query<GetShutdownStatusQueryInput, GetShutdownStatusQueryOutput>
  implements IGetShutdownStatusQuery
{
  constructor(
    @Inject(ServiceToken.SHUTDOWN_CACHE)
    private readonly _shutdownCache: ShutdownCacheService,
  ) {
    super();
  }

  protected async implementation(): Promise<GetShutdownStatusQueryOutput> {
    const { gameId, merchantId } = this._input;

    if (gameId && merchantId) {
      return this._shutdownCache.isShutdown(gameId, merchantId);
    }

    const active = await this._dbContext.shutdownRepository.findAllActive();
    return {
      isShutdown: active.length > 0,
      shutdowns: active.map((s) => ({
        shutdownId: s.shutdownId,
        level: s.level,
        gameId: s.gameId,
        merchantId: s.merchantId,
        isActive: s.isActive,
        reason: s.reason,
      })),
    };
  }
}
