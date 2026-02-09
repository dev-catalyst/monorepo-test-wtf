import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { AggregatorAPIService } from '@wtfstudios/common';

import { CommandToken, DIToken } from '../common/di-tokens';
import { GameDifficultyModule } from '../game-difficulty/game-difficulty.module';
import { GetBalanceCommand } from './application/commands/get-balance.command';
import { PlaceBetCommand } from './application/commands/place-bet.command';
import { SettleGameCommand } from './application/commands/settle-game.command';
import { StartGameCommand } from './application/commands/start-game.command';
import { GameRoundController } from './infrastructure/api/game-round.controller';

@Module({
  imports: [HttpModule, GameDifficultyModule],
  controllers: [GameRoundController],
  providers: [
    {
      provide: DIToken.AGGREGATOR_SERVICE,
      useClass: AggregatorAPIService,
    },
    {
      provide: CommandToken.GAME_ROUND_PLACE_BET,
      useClass: PlaceBetCommand,
    },
    {
      provide: CommandToken.GAME_ROUND_START_GAME,
      useClass: StartGameCommand,
    },
    {
      provide: CommandToken.GAME_ROUND_SETTLE_GAME,
      useClass: SettleGameCommand,
    },
    {
      provide: CommandToken.GAME_ROUND_GET_BALANCE,
      useClass: GetBalanceCommand,
    },
  ],
  exports: [],
})
export class GameRoundModule {}
