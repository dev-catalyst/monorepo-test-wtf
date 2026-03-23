import { ConflictException, Inject, Injectable, Scope } from '@nestjs/common';

import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateIf,
} from 'class-validator';

import { ShutdownLevel } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import type { PendingTransactionResult } from '../../domain/dtos/shutdown-audit.dto';
import { ShutdownAuditAction } from '../../domain/dtos/shutdown-audit.dto';
import { Shutdown } from '../../domain/entities/shutdown.entity';
import type { IShutdownAuditService } from '../services/shutdown-audit.service.interface';
import type { IShutdownTransactionHandlerService } from '../services/shutdown-transaction-handler.service.interface';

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

  @IsBoolean()
  @IsOptional()
  refundPendingBets?: boolean;
}

export class TriggerShutdownCommandOutput {
  id!: string;
  level!: ShutdownLevel;
  reason!: string;
  pendingTransactions?: PendingTransactionResult;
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
  constructor(
    @Inject(ServiceToken.SHUTDOWN_AUDIT_SERVICE)
    private readonly auditService: IShutdownAuditService,
    @Inject(ServiceToken.SHUTDOWN_TRANSACTION_HANDLER)
    private readonly transactionHandler: IShutdownTransactionHandlerService,
  ) {
    super();
  }

  protected async implementation(): Promise<TriggerShutdownCommandOutput> {
    const { level, game_id, merchant_id, reason, refundPendingBets } =
      this._input;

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

    // Log to audit trail
    await this.auditService.logAction(this._dbContext, {
      shutdownId: shutdown.shutdownId,
      action: ShutdownAuditAction.TRIGGERED,
      details: {
        level,
        game_id,
        merchant_id,
        reason,
      },
    });

    // Handle pending transactions with optional refund
    let pendingTransactions: PendingTransactionResult | undefined;
    if (refundPendingBets) {
      pendingTransactions =
        await this.transactionHandler.handlePendingTransactions(
          shutdown.shutdownId,
          level,
          game_id,
          merchant_id,
          true,
        );
    }

    // Kafka consumer handles cache update via SHUTDOWN_INITIALIZED event
    shutdown.initializeShutdown(this._eventDispatcher);

    return {
      id: shutdown.shutdownId,
      level: shutdown.level,
      reason: shutdown.reason,
      ...(refundPendingBets && { pendingTransactions }),
    };
  }
}
