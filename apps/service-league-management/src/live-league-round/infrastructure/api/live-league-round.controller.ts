import { Body, Controller, Inject, Post } from '@nestjs/common';

import { CommandToken } from '../../../common/di-tokens';
import {
  type ILiveLeaguePlaceBetCommand,
  LiveLeaguePlaceBetCommandInput,
} from '../../application/commands/live-league-place-bet.command';

@Controller('live-league-round')
export class LiveLeagueRoundController {
  constructor(
    @Inject(CommandToken.LEAGUE_ROUND_PLACE_BET)
    private readonly _placeLeagueBetCommand: ILiveLeaguePlaceBetCommand,
  ) {}

  @Post('bet')
  placeBet(@Body() body: LiveLeaguePlaceBetCommandInput) {
    return this._placeLeagueBetCommand.execute(body);
  }
}
