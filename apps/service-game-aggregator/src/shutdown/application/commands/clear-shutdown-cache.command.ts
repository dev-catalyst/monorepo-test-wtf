import { Inject, Injectable, Scope } from '@nestjs/common';

import { type IShutdownStateService, ShutdownLevel } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';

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
    @Inject(ServiceToken.SHUTDOWN_STATE_SERVICE)
    private readonly _shutdownCache: IShutdownStateService,
  ) {
    super();
  }

  protected async implementation(): Promise<void> {
    const { level, gameId, merchantId } = this._input;

    await this._shutdownCache.clearShutdown(level, gameId, merchantId);
  }
}
