import {
  BadRequestException,
  Body,
  Controller,
  Inject,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiResponse } from '@nestjs/swagger';

import { ActorType, AuditAction, ResourceType } from '@wtfstudios/common';

import { Audit } from '../../../audit/infrastructure/decorators/audit.decorator';
import { CommandToken } from '../../../common/di-tokens';
import { AdminGuard } from '../../../common/infrastructure/guards/admin.guard';
import { MerchantGuard } from '../../../common/infrastructure/guards/merchant.guard';
import { type ICloseAllPlayerSessionsCommand } from '../../application/commands/close-all-player-sessions.command';
import {
  type IInvalidateSessionCommand,
  InvalidateSessionCommandInput,
  InvalidateSessionCommandOutput,
} from '../../application/commands/invalidate-session.command';

@Controller('game-sessions')
export class GameSessionController {
  constructor(
    @Inject(CommandToken.INVALIDATE_GAME_SESSION)
    private readonly _invalidateSessionCommand: IInvalidateSessionCommand,
    @Inject(CommandToken.CLOSE_ALL_PLAYER_SESSIONS)
    private readonly _closeAllPlayerSessionsCommand: ICloseAllPlayerSessionsCommand,
  ) {}

  @UseGuards(MerchantGuard)
  @Post(':sessionId/invalidate')
  @Audit({
    action: AuditAction.SESSION_INVALIDATED,
    resourceType: ResourceType.SESSION,
    extractResourceId: (req) => req.params['sessionId'],
  })
  @ApiResponse({
    status: 200,
    description: 'Session invalidated successfully',
    type: InvalidateSessionCommandOutput,
  })
  @ApiResponse({
    status: 400,
    description: 'Session already invalidated or invalid request',
  })
  @ApiResponse({
    status: 403,
    description: 'Merchant not authorized to invalidate this session',
  })
  @ApiResponse({
    status: 404,
    description: 'Session not found',
  })
  async invalidateSession(
    @Param('sessionId') sessionId: string,
    @Body() body: Omit<InvalidateSessionCommandInput, 'sessionId'>,
  ): Promise<InvalidateSessionCommandOutput> {
    return this._invalidateSessionCommand.execute({
      sessionId,
      ...body,
    });
  }

  @UseGuards(AdminGuard)
  @Post('players/:playerId/invalidate')
  @Audit({
    action: AuditAction.SESSION_INVALIDATED,
    resourceType: ResourceType.SESSION,
    actorType: ActorType.ADMIN,
    extractResourceId: (req) => req.params['playerId'],
  })
  @ApiOperation({
    summary: 'Force close all sessions for a player',
    description:
      'Admin endpoint to close all active sessions for a specific player',
  })
  @ApiParam({
    name: 'playerId',
    description: 'The player ID to close sessions for',
    type: String,
  })
  @ApiQuery({
    name: 'merchant_id',
    description: 'The merchant ID',
    type: String,
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Sessions closed successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing admin API key',
  })
  async closeAllPlayerSessions(
    @Param('playerId') playerId: string,
    @Query('merchant_id') merchantId: string,
  ) {
    if (!merchantId) {
      throw new BadRequestException('merchant_id query parameter is required');
    }

    return this._closeAllPlayerSessionsCommand.execute({
      playerId,
      merchantId,
    });
  }
}
