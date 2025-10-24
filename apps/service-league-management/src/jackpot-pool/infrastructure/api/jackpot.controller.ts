import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';

import { CommandToken, QueryToken } from '../../../common/di-tokens';
import {
  type IUpdateJackpotPoolCommand,
  UpdateJackpotPoolCommandInput,
  UpdateJackpotPoolCommandOutput,
} from '../../application/commands/update-jackpot-pool.command';
import {
  GetJackpotQueryInput,
  GetJackpotQueryOutput,
  type IGetJackpotPoolQuery,
} from '../../application/queries/get-jackpot.query';

@ApiTags('Jackpot')
@Controller('jackpots')
export class JackpotController {
  constructor(
    @Inject(QueryToken.GET_JACKPOT_POOL)
    private readonly _getJackpotPoolQuery: IGetJackpotPoolQuery,
    @Inject(CommandToken.UPDATE_JACKPOT)
    private readonly _updateJackpotPoolCommand: IUpdateJackpotPoolCommand,
  ) {}

  @Get()
  @ApiResponse({
    status: 200,
    description: 'Jackpot details',
    type: GetJackpotQueryOutput,
  })
  @ApiResponse({
    status: 404,
    description: 'Jackpot not found',
  })
  getJackpotPool(
    @Query() query: GetJackpotQueryInput,
  ): Promise<GetJackpotQueryOutput> {
    return this._getJackpotPoolQuery.execute(query);
  }

  @Patch(':jackpotId')
  @ApiResponse({
    status: 200,
    description: 'Jackpot updated successfully',
    type: UpdateJackpotPoolCommandOutput,
  })
  @ApiResponse({
    status: 404,
    description: 'Jackpot not found',
  })
  updateJackpotPool(
    @Param('jackpotId') jackpotId: string,
    @Body() body: Omit<UpdateJackpotPoolCommandInput, 'jackpotId'>,
  ): Promise<UpdateJackpotPoolCommandOutput> {
    const input: UpdateJackpotPoolCommandInput = {
      jackpotId,
      ...body,
    };
    return this._updateJackpotPoolCommand.execute(input);
  }
}
