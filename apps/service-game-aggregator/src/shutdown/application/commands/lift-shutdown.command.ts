import { Injectable, NotFoundException, Scope } from '@nestjs/common';

import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { Command } from '../../../common/application/command.interface';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

export class LiftShutdownCommandInput {
  @IsEnum(ShutdownLevel)
  level!: ShutdownLevel;

  @IsOptional()
  @IsUUID()
  gameId?: string;

  @IsOptional()
  @IsUUID()
  merchantId?: string;
}

export class LiftShutdownCommandOutput {
  shutdownId!: string;
  level!: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  isActive!: boolean;
  reason!: string;
}

export interface ILiftShutdownCommand {
  execute(input: LiftShutdownCommandInput): Promise<LiftShutdownCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class LiftShutdownCommand
  extends Command<LiftShutdownCommandInput, LiftShutdownCommandOutput>
  implements ILiftShutdownCommand
{
  constructor() {
    super();
  }

  protected async implementation(): Promise<LiftShutdownCommandOutput> {
    const { level, gameId, merchantId } = this._input;

    const shutdown = await this._dbContext.shutdownRepository.findActive(
      level,
      gameId,
      merchantId,
    );

    if (!shutdown) {
      throw new NotFoundException('No active shutdown found at this level');
    }

    // Update database
    const lifted = await this._dbContext.shutdownRepository.lift(
      shutdown.shutdownId,
    );

    lifted.liftShutdown(this._eventDispatcher);

    return {
      shutdownId: lifted.shutdownId,
      level: lifted.level,
      gameId: lifted.gameId,
      merchantId: lifted.merchantId,
      isActive: lifted.isActive,
      reason: lifted.reason,
    };
  }
}
