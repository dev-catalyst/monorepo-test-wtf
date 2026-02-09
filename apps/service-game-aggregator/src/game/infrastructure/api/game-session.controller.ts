import {
  Body,
  Controller,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { CommandToken } from '../../../common/di-tokens';
import { MerchantGuard } from '../../../common/infrastructure/guards/merchant.guard';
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
  ) {}

  @UseGuards(MerchantGuard)
  @Post(':sessionId/invalidate')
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
}
