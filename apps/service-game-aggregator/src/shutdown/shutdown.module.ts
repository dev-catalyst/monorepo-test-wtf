import { Global, Module } from '@nestjs/common';

import { ShutdownStateService } from '@wtfstudios/common';

import { CommandToken, QueryToken, ServiceToken } from '../common/di-tokens';
import { ClearShutdownCacheCommand } from './application/commands/clear-shutdown-cache.command';
import { LiftShutdownCommand } from './application/commands/lift-shutdown.command';
import { SetShutdownCacheCommand } from './application/commands/set-shutdown-cache.command';
import { TriggerShutdownCommand } from './application/commands/trigger-shutdown.command';
import { GetActiveShutdownsQuery } from './application/queries/get-active-shutdowns.query';
import { GetShutdownHistoryQuery } from './application/queries/get-shutdown-history.query';
import { GetShutdownReportQuery } from './application/queries/get-shutdown-report.query';
import { GetShutdownStatusQuery } from './application/queries/get-shutdown-status.query';
import { ShutdownAuditService } from './application/services/shutdown-audit.service';
import { ShutdownTransactionHandlerService } from './application/services/shutdown-transaction-handler.service';
import { ShutdownController } from './infrastructure/api/shutdown.controller';
import { ShutdownControllerKafka } from './infrastructure/kafka/shutdown.controller.kafka';

@Global()
@Module({
  imports: [],
  controllers: [ShutdownController, ShutdownControllerKafka],
  providers: [
    // Services
    {
      provide: ServiceToken.SHUTDOWN_STATE_SERVICE,
      useClass: ShutdownStateService,
    },
    {
      provide: ServiceToken.SHUTDOWN_AUDIT_SERVICE,
      useClass: ShutdownAuditService,
    },
    {
      provide: ServiceToken.SHUTDOWN_TRANSACTION_HANDLER,
      useClass: ShutdownTransactionHandlerService,
    },
    // Commands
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
    // Queries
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
    {
      provide: QueryToken.GET_SHUTDOWN_REPORT,
      useClass: GetShutdownReportQuery,
    },
  ],
  exports: [
    {
      provide: ServiceToken.SHUTDOWN_STATE_SERVICE,
      useClass: ShutdownStateService,
    },
  ],
})
export class ShutdownModule {}
