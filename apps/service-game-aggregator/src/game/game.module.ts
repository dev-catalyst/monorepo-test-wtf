import { Module } from '@nestjs/common';

import { CommandToken, QueryToken, ServiceToken } from '../common/di-tokens';
import { AdminGuard } from '../common/infrastructure/guards/admin.guard';
import { MerchantModule } from '../merchant/merchant.module';
import { ActivateGameSessionCommand } from './application/commands/activate-game-session-command.service';
import { CloseAllPlayerSessionsCommand } from './application/commands/close-all-player-sessions.command';
import { InitGameSessionCommand } from './application/commands/init-game-session.command';
import { InvalidateSessionCommand } from './application/commands/invalidate-session.command';
import { ListGameSessionActivitiesQuery } from './application/queries/list-game-session-activities.query';
import { ListGamesQuery } from './application/queries/list-games.query';
import { GameSessionActivityService } from './application/services/game-session-activity.service';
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
      provide: QueryToken.LIST_GAME_SESSION_ACTIVITIES,
      useClass: ListGameSessionActivitiesQuery,
    },
    {
      provide: CommandToken.INIT_GAME_SESSION,
      useClass: InitGameSessionCommand,
    },
    {
      provide: CommandToken.ACTIVATE_GAME_SESSION,
      useClass: ActivateGameSessionCommand,
    },
    {
      provide: CommandToken.CLOSE_ALL_PLAYER_SESSIONS,
      useClass: CloseAllPlayerSessionsCommand,
    },
    {
      provide: CommandToken.INVALIDATE_GAME_SESSION,
      useClass: InvalidateSessionCommand,
    },
    {
      provide: ServiceToken.GAME_SESSION_ACTIVITY_SERVICE,
      useClass: GameSessionActivityService,
    },
    SessionExpirationProcessor,
    AdminGuard,
  ],
  exports: [
    {
      provide: ServiceToken.GAME_SESSION_ACTIVITY_SERVICE,
      useClass: GameSessionActivityService,
    },
  ],
})
export class GameModule {}
