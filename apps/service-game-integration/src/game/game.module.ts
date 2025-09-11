import { Module } from '@nestjs/common';

import { CommandToken, QueryToken } from '../common/di-tokens';
import { DatabaseClientModule } from '../common/infrastructure/db-client/db-client.module';
import { MerchantModule } from '../merchant/merchant.module';
import { InitGameSessionCommand } from './application/commands/init-game-session.command';
import { ListGamesQuery } from './application/queries/list-games.query';
import { GameController } from './infrastructure/api/game.controller';
import { QueueProcessor } from './infrastructure/queue/queue.processor';

@Module({
  imports: [DatabaseClientModule, MerchantModule],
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
    QueueProcessor,
  ],
  exports: [],
})
export class GameModule {}
