import { HttpModule, HttpService } from '@nestjs/axios';
import { Module } from '@nestjs/common';

import { CommandToken, DIToken } from '../common/di-tokens';
import { GameDifficultyModule } from '../game-difficulty/game-difficulty.module';
import { PlaceBetCommand } from './application/commands/place-bet.command';
import { SettleGameCommand } from './application/commands/settle-game.command';
import { StartGameCommand } from './application/commands/start-game.command';
import { GameRoundController } from './infrastructure/api/game-round.controller';

@Module({
  imports: [HttpModule, GameDifficultyModule],
  controllers: [GameRoundController],
  providers: [
    {
      provide: DIToken.HTTP_SERVICE,
      useExisting: HttpService,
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
  ],
  exports: [],
})
export class GameRoundModule {}
