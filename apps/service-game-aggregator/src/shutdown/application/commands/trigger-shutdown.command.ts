import { ConflictException, Injectable, Scope } from '@nestjs/common';

import {
  IsEnum,
  IsNotEmpty,
  IsString,
  IsUUID,
  ValidateIf,
} from 'class-validator';

import { Command } from '../../../common/application/command.interface';
import { Shutdown } from '../../domain/entities/shutdown.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

export class TriggerShutdownCommandInput {
  @IsEnum(ShutdownLevel)
  level!: ShutdownLevel;

  @ValidateIf(
    (o) =>
      o.level === ShutdownLevel.GAME || o.level === ShutdownLevel.GAME_MERCHANT,
  )
  @IsNotEmpty({
    message: 'game_id is required for GAME and GAME_MERCHANT levels',
  })
  @IsUUID(undefined, { message: 'game_id must be a valid UUID' })
  game_id?: string;

  @ValidateIf(
    (o) =>
      o.level === ShutdownLevel.MERCHANT ||
      o.level === ShutdownLevel.GAME_MERCHANT,
  )
  @IsNotEmpty({
    message: 'merchant_id is required for MERCHANT and GAME_MERCHANT levels',
  })
  @IsUUID(undefined, { message: 'merchant_id must be a valid UUID' })
  merchant_id?: string;

  @IsString()
  @IsNotEmpty()
  reason!: string;
}

export class TriggerShutdownCommandOutput {
  id!: string;
  level!: ShutdownLevel;
  reason!: string;
}

export interface ITriggerShutdownCommand {
  execute(
    input: TriggerShutdownCommandInput,
  ): Promise<TriggerShutdownCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class TriggerShutdownCommand
  extends Command<TriggerShutdownCommandInput, TriggerShutdownCommandOutput>
  implements ITriggerShutdownCommand
{
  constructor() {
    super();
  }

  protected async implementation(): Promise<TriggerShutdownCommandOutput> {
    const { level, game_id, merchant_id, reason } = this._input;

    // Check if already shutdown at this level
    const existing = await this._dbContext.shutdownRepository.findActive(
      level,
      game_id,
      merchant_id,
    );

    if (existing) {
      throw new ConflictException(`SHUTDOWN:${level}; Already active.`);
    }

    // Create shutdown record
    const shutdown = await this._dbContext.shutdownRepository.create(
      new Shutdown({
        level,
        gameId: game_id,
        merchantId: merchant_id,
        isActive: true,
        reason,
      }),
    );

    // Kafka consumer handles cache update via SHUTDOWN_INITIALIZED event
    shutdown.initializeShutdown(this._eventDispatcher);

    return {
      id: shutdown.shutdownId,
      level: shutdown.level,
      reason: shutdown.reason,
    };
  }
}
