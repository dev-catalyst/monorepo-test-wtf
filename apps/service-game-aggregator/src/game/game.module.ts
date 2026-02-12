import { Module } from '@nestjs/common';

import { CommandToken, QueryToken } from '../common/di-tokens';
import { MerchantModule } from '../merchant/merchant.module';
import { InitGameSessionCommand } from './application/commands/init-game-session.command';
import { InvalidateSessionCommand } from './application/commands/invalidate-session.command';
import { UpdateGameSessionCommand } from './application/commands/update-game-session.command';
import { ListGamesQuery } from './application/queries/list-games.query';
import { GameSessionController } from './infrastructure/api/game-session.controller';
import { GameController } from './infrastructure/api/game.controller';
import { SessionExpirationProcessor } from './infrastructure/job-queue/session-expiration.processor';
import { GameSessionControllerKafka } from './infrastructure/kafka/game-session.controller';

@Module({
  imports: [MerchantModule],
  controllers: [
    GameSessionController,
    GameController,
    GameSessionControllerKafka,
  ],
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
    {
      provide: CommandToken.INVALIDATE_GAME_SESSION,
      useClass: InvalidateSessionCommand,
    },
    SessionExpirationProcessor,
  ],
  exports: [],
})
export class GameModule {}
