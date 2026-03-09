import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';

import { CommandToken, QueryToken } from '../../../common/di-tokens';
import { AdminGuard } from '../../../common/infrastructure/guards/admin.guard';
import {
  type IUpdateMerchantGameBetLimitsCommand,
  UpdateMerchantGameBetLimitsCommandInput,
} from '../../application/commands/update-merchant-game-bet-limits.command';
import {
  GetMerchantGameConfigQueryOutput,
  type IGetMerchantGameConfigQuery,
} from '../../application/queries/get-merchant-game-config.query';
import { MerchantGame } from '../../domain/entities/merchant-game.entity';

@ApiTags('Merchant Game')
@Controller('merchant-games')
export class MerchantGameController {
  constructor(
    @Inject(QueryToken.GET_MERCHANT_GAME_CONFIG)
    private readonly _getConfigQuery: IGetMerchantGameConfigQuery,

    @Inject(CommandToken.UPDATE_MERCHANT_GAME_CONFIG)
    private readonly _updateBetLimitsCommand: IUpdateMerchantGameBetLimitsCommand,
  ) {}

  /**
   * ⭐ Get config
   */
  @UseGuards(AdminGuard)
  @Get(':merchantId/:gameId')
  @ApiResponse({
    status: 200,
    description: 'Merchant game config',
    type: MerchantGame,
  })
  getOne(
    @Param('merchantId') merchantId: string,
    @Param('gameId') gameId: string,
  ): Promise<GetMerchantGameConfigQueryOutput> {
    return this._getConfigQuery.execute({
      merchantId,
      gameId,
    });
  }

  /**
   * ⭐ Update bet limits (partial)
   */
  @UseGuards(AdminGuard)
  @Post(':merchantId/:gameId')
  @ApiResponse({
    status: 200,
    description: 'Merchant bet limits updated',
    type: MerchantGame,
  })
  updateBetLimits(
    @Param('merchantId') merchantId: string,
    @Param('gameId') gameId: string,
    @Body()
    body: Omit<
      UpdateMerchantGameBetLimitsCommandInput,
      'merchantId' | 'gameId'
    >,
  ): Promise<MerchantGame> {
    return this._updateBetLimitsCommand.execute({
      merchantId,
      gameId,
      ...body,
    });
  }
}
