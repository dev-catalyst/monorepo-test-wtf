import { Inject, Injectable, NotFoundException, Scope } from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import { Command } from '../../../common/application/command.interface';
import { DbContextToken } from '../../../common/di-tokens';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { ShutdownLiftedEvent } from '../../domain/events/shutdown-lifted.event';
import type { IShutdownRepository } from '../boundaries/shutdown-repository.interface';
import { ShutdownCacheService } from '../services/shutdown-cache.service';

export class LiftShutdownCommandInput {
  level!: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  liftedBy!: string;
}

export interface ILiftShutdownCommand {
  execute(input: LiftShutdownCommandInput): Promise<ShutdownState>;
}

@Injectable({ scope: Scope.REQUEST })
export class LiftShutdownCommand
  extends Command<LiftShutdownCommandInput, ShutdownState>
  implements ILiftShutdownCommand
{
  constructor(
    @Inject(DbContextToken.SHUTDOWN_REPOSITORY)
    private readonly _shutdownRepository: IShutdownRepository,
    private readonly _shutdownCache: ShutdownCacheService,
  ) {
    super();
  }

  protected async implementation(): Promise<ShutdownState> {
    const { level, gameId, merchantId, liftedBy } = this._input;

    const shutdown = await this._shutdownRepository.findActive(
      level,
      gameId,
      merchantId,
    );

    if (!shutdown) {
      throw new NotFoundException('No active shutdown found at this level');
    }

    // Update database
    const lifted = await this._shutdownRepository.lift(shutdown.id, liftedBy);

    // Clear cache
    await this._shutdownCache.clearShutdown(level, gameId, merchantId);

    // Register event (dispatched automatically by Command base class after commit)
    this._eventDispatcher.register(
      new ShutdownLiftedEvent(randomUUID(), {
        shutdownId: lifted.id,
        level: lifted.level,
        gameId: lifted.gameId,
        merchantId: lifted.merchantId,
        liftedBy,
        liftedAt: lifted.liftedAt!,
      }),
    );

    return lifted;
  }
}
