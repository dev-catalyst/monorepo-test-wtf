import { Global, Module } from '@nestjs/common';

import { CommandToken, QueryToken, ServiceToken } from '../common/di-tokens';
import { ClearShutdownCacheCommand } from './application/commands/clear-shutdown-cache.command';
import { LiftShutdownCommand } from './application/commands/lift-shutdown.command';
import { SetShutdownCacheCommand } from './application/commands/set-shutdown-cache.command';
import { TriggerShutdownCommand } from './application/commands/trigger-shutdown.command';
import { GetActiveShutdownsQuery } from './application/queries/get-active-shutdowns.query';
import { GetShutdownHistoryQuery } from './application/queries/get-shutdown-history.query';
import { GetShutdownStatusQuery } from './application/queries/get-shutdown-status.query';
import { ShutdownController } from './infrastructure/api/shutdown.controller';
import { ShutdownControllerKafka } from './infrastructure/kafka/shutdown.controller.kafka';
import { ShutdownCacheService } from './infrastructure/services/shutdown-cache.service';

@Global()
@Module({
  imports: [],
  controllers: [ShutdownController, ShutdownControllerKafka],
  providers: [
    {
      provide: ServiceToken.SHUTDOWN_CACHE,
      useClass: ShutdownCacheService,
    },
    {
      provide: CommandToken.TRIGGER_SHUTDOWN,
      useClass: TriggerShutdownCommand,
    },
    {
      provide: CommandToken.LIFT_SHUTDOWN,
      useClass: LiftShutdownCommand,
    },
    {
      provide: CommandToken.SET_SHUTDOWN_CACHE,
      useClass: SetShutdownCacheCommand,
    },
    {
      provide: CommandToken.CLEAR_SHUTDOWN_CACHE,
      useClass: ClearShutdownCacheCommand,
    },
    {
      provide: QueryToken.GET_SHUTDOWN_STATUS,
      useClass: GetShutdownStatusQuery,
    },
    {
      provide: QueryToken.GET_ACTIVE_SHUTDOWNS,
      useClass: GetActiveShutdownsQuery,
    },
    {
      provide: QueryToken.GET_SHUTDOWN_HISTORY,
      useClass: GetShutdownHistoryQuery,
    },
  ],
  exports: [
    {
      provide: ServiceToken.SHUTDOWN_CACHE,
      useClass: ShutdownCacheService,
    },
  ],
})
export class ShutdownModule {}
