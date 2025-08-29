import { Module } from '@nestjs/common';

import { CommandToken, QueryToken } from '../common/di-tokens';
import { DatabaseClientModule } from '../common/infrastructure/db-client/db-client.module';
import { InitGameCommand } from './application/commands/init-game.command';
import { ListGamesQuery } from './application/queries/list-games.query';
import { GameController } from './infrastructure/api/game.controller';

@Module({
  imports: [DatabaseClientModule],
  controllers: [GameController],
  providers: [
    {
      provide: QueryToken.LIST_GAMES,
      useClass: ListGamesQuery,
    },
    {
      provide: CommandToken.INIT_GAME,
      useClass: InitGameCommand,
    },
  ],
  exports: [],
})
export class GameModule {}
