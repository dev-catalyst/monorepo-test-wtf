import { Module } from '@nestjs/common';

import { CommandToken, QueryToken } from '../common/di-tokens';
import { MerchantModule } from '../merchant/merchant.module';
import { InitGameSessionCommand } from './application/commands/init-game-session.command';
import { UpdateGameSessionCommand } from './application/commands/update-game-session.command';
import { ListGamesQuery } from './application/queries/list-games.query';
import { GameController } from './infrastructure/api/game.controller';
import { SessionExpirationProcessor } from './infrastructure/job-queue/session-expiration.processor';
import { GameControllerKafka } from './infrastructure/kafka/game.controller';

@Module({
  imports: [MerchantModule],
  controllers: [GameController, GameControllerKafka],
  providers: [
    {
      provide: QueryToken.LIST_GAMES,
      useClass: ListGamesQuery,
    },
    {
      provide: CommandToken.INIT_GAME_SESSION,
      useClass: InitGameSessionCommand,
    },
    {
      provide: CommandToken.UPDATE_GAME_SESSION,
      useClass: UpdateGameSessionCommand,
    },
    SessionExpirationProcessor,
  ],
  exports: [],
})
export class GameModule {}
