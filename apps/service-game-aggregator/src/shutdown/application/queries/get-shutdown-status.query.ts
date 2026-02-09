import { Inject, Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { DbContextToken } from '../../../common/di-tokens';
import { ShutdownCheckResult } from '../../domain/dtos/shutdown-check-result.dto';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import type { IShutdownRepository } from '../boundaries/shutdown-repository.interface';
import { ShutdownCacheService } from '../services/shutdown-cache.service';

export class GetShutdownStatusQueryInput {
  gameId?: string;
  merchantId?: string;
}

export type GetShutdownStatusQueryOutput =
  | ShutdownCheckResult
  | { isShutdown: boolean; activeShutdowns: ShutdownState[] };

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
    @Inject(DbContextToken.SHUTDOWN_REPOSITORY)
    private readonly _shutdownRepository: IShutdownRepository,
    private readonly _shutdownCache: ShutdownCacheService,
  ) {
    super();
  }

  protected async implementation(): Promise<GetShutdownStatusQueryOutput> {
    const { gameId, merchantId } = this._input;

    if (gameId && merchantId) {
      return this._shutdownCache.isShutdown(gameId, merchantId);
    }

    const active = await this._shutdownRepository.findAllActive();
    return {
      isShutdown: active.length > 0,
      activeShutdowns: active,
    };
  }
}
