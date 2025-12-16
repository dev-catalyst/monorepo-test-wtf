import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CommandToken, QueryToken } from '../../../common/di-tokens';
import {
  type ILiveLeaguePlaceBetCommand,
  LiveLeaguePlaceBetCommandInput,
  LiveLeaguePlaceBetCommandOutput,
} from '../../application/commands/live-league-place-bet.command';
import {
  GetLegacyUserQuery,
  GetLegacyUserQueryInput,
  GetLegacyUserQueryOutput,
} from '../../application/queries/get-legacy-user.query';

@ApiTags('Live League Round')
@Controller('live-league-round')
export class LiveLeagueRoundController {
  constructor(
    @Inject(CommandToken.LEAGUE_ROUND_PLACE_BET)
    private readonly _placeLeagueBetCommand: ILiveLeaguePlaceBetCommand,

    @Inject(QueryToken.GET_LEGACY_USER)
    private readonly _getUserQuery: GetLegacyUserQuery,
  ) {}

  @Get('user')
  @ApiOperation({ summary: 'Fetch authenticated user details' })
  @ApiResponse({
    status: 200,
    description: 'User details fetched',
    type: GetLegacyUserQueryOutput,
  })
  @ApiResponse({ status: 400, description: 'Invalid request' })
  async getUser(
    @Query() query: GetLegacyUserQueryInput,
  ): Promise<GetLegacyUserQueryOutput> {
    return this._getUserQuery.execute(query);
  }

  @Post('bet')
  @ApiOperation({ summary: 'Place a bet in a live league round' })
  @ApiResponse({
    status: 200,
    description: 'Bet placed successfully',
    type: LiveLeaguePlaceBetCommandOutput,
  })
  @ApiResponse({ status: 400, description: 'Invalid bet request' })
  async placeBet(
    @Body() body: LiveLeaguePlaceBetCommandInput,
  ): Promise<LiveLeaguePlaceBetCommandOutput> {
    return this._placeLeagueBetCommand.execute(body);
  }
}
