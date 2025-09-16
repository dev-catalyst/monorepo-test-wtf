import { Module } from '@nestjs/common';

import { CommandToken, QueryToken } from '../common/di-tokens';
import { MerchantModule } from '../merchant/merchant.module';
import { InitGameSessionCommand } from './application/commands/init-game-session.command';
import { ListGamesQuery } from './application/queries/list-games.query';
import { GameController } from './infrastructure/api/game.controller';

@Module({
  imports: [MerchantModule],
  controllers: [GameController],
  providers: [
    {
      provide: QueryToken.LIST_GAMES,
      useClass: ListGamesQuery,
    },
    {
      provide: CommandToken.INIT_GAME_SESSION,
      useClass: InitGameSessionCommand,
    },
  ],
  exports: [],
})
export class GameModule {}
