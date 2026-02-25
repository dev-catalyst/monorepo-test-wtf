import { Inject, Injectable, Logger, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { ApiProperty } from '@nestjs/swagger';

import { IsEnum, IsOptional, IsString } from 'class-validator';
import type { Request } from 'express';

import {
  ApiErrorCode,
  BusinessLogicException,
  ResourceNotFoundException,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';
import { InvalidationReason } from '../../domain/enums/invalidation-reason.enum';
import type { IGameSessionActivityService } from '../services/game-session-activity-service.interface';

export class InvalidateSessionCommandInput {
  @IsString({ message: 'Session ID must be a valid string' })
  sessionId!: string;

  @ApiProperty({
    description: 'Reason for invalidating the session',
    enum: InvalidationReason,
    example: InvalidationReason.MERCHANT_REQUEST,
  })
  @IsEnum(InvalidationReason, {
    message: 'Reason must be a valid invalidation reason',
  })
  reason!: InvalidationReason;

  @ApiProperty({
    description: 'Optional notes about the invalidation',
    type: String,
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Notes must be a valid string' })
  notes?: string;
}

export class InvalidateSessionCommandOutput {
  @ApiProperty({
    description: 'Whether the session was successfully invalidated',
    type: Boolean,
    example: true,
  })
  success!: boolean;
}

export interface IInvalidateSessionCommand {
  execute(
    args: InvalidateSessionCommandInput,
  ): Promise<InvalidateSessionCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class InvalidateSessionCommand
  extends Command<InvalidateSessionCommandInput, InvalidateSessionCommandOutput>
  implements IInvalidateSessionCommand
{
  private readonly _logger = new Logger(InvalidateSessionCommand.name);

  constructor(
    @Inject(REQUEST) private readonly _request: Request,
    @Inject(ServiceToken.GAME_SESSION_ACTIVITY_SERVICE)
    private readonly _sessionActivityService: IGameSessionActivityService,
  ) {
    super();
  }

  protected async implementation(): Promise<InvalidateSessionCommandOutput> {
    const { sessionId, reason } = this._input;
    const merchantId = this._request.headers['x-merchant-id'] as string;

    const session = await this._dbContext.gameSessionRepository.get({
      gameSessionId: sessionId,
      merchantId,
    });

    if (!session) {
      throw new ResourceNotFoundException(
        ApiErrorCode.GAME_SESSION_NOT_FOUND,
        `Game session with ID '${sessionId}' not found`,
        'Please verify the session ID and ensure it exists',
      );
    }

    const updatedSession =
      await this._dbContext.gameSessionRepository.updateStatusIfNot(
        sessionId,
        GameSessionStatus.REVOKED,
      );

    if (!updatedSession) {
      throw new BusinessLogicException(
        ApiErrorCode.GAME_SESSION_NOT_ACTIVE,
        'Session is already invalidated',
        'This session has already been invalidated',
      );
    }

    updatedSession.invalidateSession(this._eventDispatcher);

    this._logger.warn(
      `Game session '${sessionId}' invalidated. Reason: ${reason}`,
    );

    await this._sessionActivityService.logActivity(
      sessionId,
      GameSessionActivityType.INVALIDATED,
      {
        reason,
        notes: this._input.notes,
        merchantId,
        playerId: session.playerId,
        gameId: session.gameId,
      },
    );

    return { success: true };
  }
}
