// import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { HttpService } from '@wtfstudios/common';

import { CommandToken, DIToken } from '../common/di-tokens';
import { LiveLeaguePlaceBetCommand } from './application/commands/live-league-place-bet.command';
import { LiveLeagueSettleGameCommand } from './application/commands/live-league-settle-game.command';
import { LegacyApiService } from './application/services/legacy-api.service';
import { LiveLeagueRoundController } from './infrastructure/api/live-league-round.controller';

@Module({
  imports: [],
  controllers: [LiveLeagueRoundController],
  providers: [
    {
      provide: DIToken.HTTP_SERVICE,
      useClass: HttpService,
    },
    {
      provide: CommandToken.LEAGUE_ROUND_PLACE_BET,
      useClass: LiveLeaguePlaceBetCommand,
    },
    {
      provide: CommandToken.LEAGUE_ROUND_SETTLE_GAME,
      useClass: LiveLeagueSettleGameCommand,
    },
    LegacyApiService,
  ],
  exports: [],
})
export class LiveLeagueRoundModule {}
