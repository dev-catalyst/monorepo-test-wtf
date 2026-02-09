import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';

import type { IEventDispatcher } from '@wtfstudios/common';

import { DIToken, DbContextToken } from '../../../common/di-tokens';
import { ShutdownHistoryFilters } from '../../domain/dtos/shutdown-history-filters.dto';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { ShutdownLiftedEvent } from '../../domain/events/shutdown-lifted.event';
import { ShutdownTriggeredEvent } from '../../domain/events/shutdown-triggered.event';
import type { IShutdownRepository } from '../boundaries/shutdown-repository.interface';
import { ShutdownCacheService } from './shutdown-cache.service';

export interface TriggerShutdownData {
  level: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  reason: string;
  initiatedBy: string;
}

export interface LiftShutdownData {
  level: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  liftedBy: string;
}

@Injectable()
export class ShutdownService {
  constructor(
    @Inject(DbContextToken.SHUTDOWN_REPOSITORY)
    private readonly shutdownRepository: IShutdownRepository,
    private readonly shutdownCache: ShutdownCacheService,
    @Inject(DIToken.EVENT_DISPATCHER)
    private readonly eventDispatcher: IEventDispatcher,
  ) {}

  async trigger(data: TriggerShutdownData): Promise<ShutdownState> {
    // Validate level-specific requirements
    this.validateTriggerData(data);

    // Check if already shutdown at this level
    const existing = await this.shutdownRepository.findActive(
      data.level,
      data.gameId,
      data.merchantId,
    );

    if (existing) {
      throw new ConflictException('Shutdown already active at this level');
    }

    // Create shutdown record
    const shutdown = await this.shutdownRepository.create({
      level: data.level,
      gameId: data.gameId,
      merchantId: data.merchantId,
      reason: data.reason,
      initiatedBy: data.initiatedBy,
    });

    // Update cache
    await this.shutdownCache.setShutdown(shutdown);

    // Publish Kafka event
    this.eventDispatcher.register(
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

    setImmediate(() => {
      this.eventDispatcher.dispatchEvents();
    });

    return shutdown;
  }

  async lift(data: LiftShutdownData): Promise<ShutdownState> {
    const shutdown = await this.shutdownRepository.findActive(
      data.level,
      data.gameId,
      data.merchantId,
    );

    if (!shutdown) {
      throw new NotFoundException('No active shutdown found at this level');
    }

    // Update database
    const lifted = await this.shutdownRepository.lift(
      shutdown.id,
      data.liftedBy,
    );

    // Clear cache
    await this.shutdownCache.clearShutdown(
      data.level,
      data.gameId,
      data.merchantId,
    );

    // Publish Kafka event
    this.eventDispatcher.register(
      new ShutdownLiftedEvent(randomUUID(), {
        shutdownId: lifted.id,
        level: lifted.level,
        gameId: lifted.gameId,
        merchantId: lifted.merchantId,
        liftedBy: data.liftedBy,
        liftedAt: lifted.liftedAt!,
      }),
    );

    setImmediate(() => {
      this.eventDispatcher.dispatchEvents();
    });

    return lifted;
  }

  async getStatus(gameId?: string, merchantId?: string) {
    // If specific game/merchant provided, check that combination
    if (gameId && merchantId) {
      return this.shutdownCache.isShutdown(gameId, merchantId);
    }

    // Otherwise return all active shutdowns
    const active = await this.shutdownRepository.findAllActive();
    return {
      isShutdown: active.length > 0,
      activeShutdowns: active,
    };
  }

  async getAllActive(): Promise<ShutdownState[]> {
    return this.shutdownRepository.findAllActive();
  }

  async getHistory(filters: ShutdownHistoryFilters): Promise<ShutdownState[]> {
    return this.shutdownRepository.findHistory(filters);
  }

  private validateTriggerData(data: TriggerShutdownData): void {
    switch (data.level) {
      case ShutdownLevel.SYSTEM:
        // No specific IDs required
        break;
      case ShutdownLevel.GAME:
        if (!data.gameId) {
          throw new BadRequestException('gameId required for GAME level');
        }
        break;
      case ShutdownLevel.MERCHANT:
        if (!data.merchantId) {
          throw new BadRequestException(
            'merchantId required for MERCHANT level',
          );
        }
        break;
      case ShutdownLevel.GAME_MERCHANT:
        if (!data.gameId || !data.merchantId) {
          throw new BadRequestException(
            'Both gameId and merchantId required for GAME_MERCHANT level',
          );
        }
        break;
    }
  }
}
