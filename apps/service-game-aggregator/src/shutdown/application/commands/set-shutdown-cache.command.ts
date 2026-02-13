import { Inject, Injectable, Scope } from '@nestjs/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { Shutdown } from '../../domain/entities/shutdown.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import type { IShutdownCacheService } from '../boundaries/shutdown-cache-service.interface';

export class SetShutdownCacheCommandInput {
  shutdownId!: string;
  level!: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  reason!: string;
}

export interface ISetShutdownCacheCommand {
  execute(input: SetShutdownCacheCommandInput): Promise<void>;
}

@Injectable({ scope: Scope.REQUEST })
export class SetShutdownCacheCommand
  extends Command<SetShutdownCacheCommandInput, void>
  implements ISetShutdownCacheCommand
{
  constructor(
    @Inject(ServiceToken.SHUTDOWN_CACHE)
    private readonly _shutdownCache: IShutdownCacheService,
  ) {
    super();
  }

  protected async implementation(): Promise<void> {
    const { shutdownId, level, gameId, merchantId, reason } = this._input;

    const shutdown = new Shutdown({
      shutdownId,
      level,
      gameId,
      merchantId,
      isActive: true,
      reason,
    });

    await this._shutdownCache.setShutdown(shutdown);
  }
}
