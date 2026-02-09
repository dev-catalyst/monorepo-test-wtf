import { Module } from '@nestjs/common';

import {
  CommandToken,
  DbContextToken,
  QueryToken,
  ServiceToken,
} from '../common/di-tokens';
import { LiftShutdownCommand } from './application/commands/lift-shutdown.command';
import { TriggerShutdownCommand } from './application/commands/trigger-shutdown.command';
import { GetActiveShutdownsQuery } from './application/queries/get-active-shutdowns.query';
import { GetShutdownHistoryQuery } from './application/queries/get-shutdown-history.query';
import { GetShutdownStatusQuery } from './application/queries/get-shutdown-status.query';
import { ShutdownCacheService } from './application/services/shutdown-cache.service';
import { ShutdownController } from './infrastructure/api/shutdown.controller';
import { ShutdownRepository } from './infrastructure/persistence/shutdown.repository';

@Module({
  imports: [],
  controllers: [ShutdownController],
  providers: [
    ShutdownCacheService,
    {
      provide: ServiceToken.SHUTDOWN_CACHE,
      useExisting: ShutdownCacheService,
    },
    {
      provide: DbContextToken.SHUTDOWN_REPOSITORY,
      useClass: ShutdownRepository,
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
  exports: [ServiceToken.SHUTDOWN_CACHE, DbContextToken.SHUTDOWN_REPOSITORY],
})
export class ShutdownModule {}
