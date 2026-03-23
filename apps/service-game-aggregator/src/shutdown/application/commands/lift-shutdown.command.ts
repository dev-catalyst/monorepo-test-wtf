import { Inject, Injectable, NotFoundException, Scope } from '@nestjs/common';

import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { ShutdownLevel } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { ShutdownAuditAction } from '../../domain/dtos/shutdown-audit.dto';
import type { IShutdownAuditService } from '../services/shutdown-audit.service.interface';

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
  constructor(
    @Inject(ServiceToken.SHUTDOWN_AUDIT_SERVICE)
    private readonly auditService: IShutdownAuditService,
  ) {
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

    // Log to audit trail
    await this.auditService.logAction(this._dbContext, {
      shutdownId: lifted.shutdownId,
      action: ShutdownAuditAction.LIFTED,
      details: {
        level: lifted.level,
        gameId: lifted.gameId,
        merchantId: lifted.merchantId,
      },
    });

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
