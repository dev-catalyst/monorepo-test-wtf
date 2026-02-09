import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Scope,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import { Command } from '../../../common/application/command.interface';
import { DbContextToken } from '../../../common/di-tokens';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { ShutdownTriggeredEvent } from '../../domain/events/shutdown-triggered.event';
import type { IShutdownRepository } from '../boundaries/shutdown-repository.interface';
import { ShutdownCacheService } from '../services/shutdown-cache.service';

export class TriggerShutdownCommandInput {
  level!: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  reason!: string;
  initiatedBy!: string;
  confirmSystemShutdown?: boolean;
}

export interface ITriggerShutdownCommand {
  execute(input: TriggerShutdownCommandInput): Promise<ShutdownState>;
}

@Injectable({ scope: Scope.REQUEST })
export class TriggerShutdownCommand
  extends Command<TriggerShutdownCommandInput, ShutdownState>
  implements ITriggerShutdownCommand
{
  constructor(
    @Inject(DbContextToken.SHUTDOWN_REPOSITORY)
    private readonly _shutdownRepository: IShutdownRepository,
    private readonly _shutdownCache: ShutdownCacheService,
  ) {
    super();
  }

  protected async implementation(): Promise<ShutdownState> {
    const { level, gameId, merchantId, reason, initiatedBy } = this._input;

    // Require confirmation for system-wide shutdown
    if (level === ShutdownLevel.SYSTEM && !this._input.confirmSystemShutdown) {
      throw new BadRequestException(
        'System-wide shutdown requires confirmSystemShutdown=true',
      );
    }

    // Validate level-specific requirements
    this.validateTriggerData();

    // Check if already shutdown at this level
    const existing = await this._shutdownRepository.findActive(
      level,
      gameId,
      merchantId,
    );

    if (existing) {
      throw new ConflictException('Shutdown already active at this level');
    }

    // Create shutdown record
    const shutdown = await this._shutdownRepository.create({
      level,
      gameId,
      merchantId,
      reason,
      initiatedBy,
    });

    // Update cache
    await this._shutdownCache.setShutdown(shutdown);

    // Register event (dispatched automatically by Command base class after commit)
    this._eventDispatcher.register(
      new ShutdownTriggeredEvent(randomUUID(), {
        shutdownId: shutdown.id,
        level: shutdown.level,
        gameId: shutdown.gameId,
        merchantId: shutdown.merchantId,
        reason: shutdown.reason,
        initiatedBy: shutdown.initiatedBy,
        initiatedAt: shutdown.initiatedAt,
      }),
    );

    return shutdown;
  }

  private validateTriggerData(): void {
    const { level, gameId, merchantId } = this._input;

    switch (level) {
      case ShutdownLevel.SYSTEM:
        break;
      case ShutdownLevel.GAME:
        if (!gameId) {
          throw new BadRequestException('gameId required for GAME level');
        }
        break;
      case ShutdownLevel.MERCHANT:
        if (!merchantId) {
          throw new BadRequestException(
            'merchantId required for MERCHANT level',
          );
        }
        break;
      case ShutdownLevel.GAME_MERCHANT:
        if (!gameId || !merchantId) {
          throw new BadRequestException(
            'Both gameId and merchantId required for GAME_MERCHANT level',
          );
        }
        break;
    }
  }
}
