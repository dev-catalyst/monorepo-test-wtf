import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import type { IShutdownCacheService } from '../boundaries/shutdown-cache-service.interface';

export class ClearShutdownCacheCommandInput {
  level!: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
}

export interface IClearShutdownCacheCommand {
  execute(input: ClearShutdownCacheCommandInput): Promise<void>;
}

@Injectable({ scope: Scope.REQUEST })
export class ClearShutdownCacheCommand
  extends Command<ClearShutdownCacheCommandInput, void>
  implements IClearShutdownCacheCommand
{
  constructor(
    @Inject(ServiceToken.SHUTDOWN_CACHE)
    private readonly _shutdownCache: IShutdownCacheService,
  ) {
    super();
  }

  protected async implementation(): Promise<void> {
    const { level, gameId, merchantId } = this._input;

    await this._shutdownCache.clearShutdown(level, gameId, merchantId);
  }
}
