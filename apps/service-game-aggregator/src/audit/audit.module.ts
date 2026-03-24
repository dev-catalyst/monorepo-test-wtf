import { Module } from '@nestjs/common';

import { CommandToken, QueryToken, ServiceToken } from '../common/di-tokens';
import { CreateAuditLogCommand } from './application/commands/create-audit-log.command';
import { GetAuditLogsQuery } from './application/queries/get-audit-logs.query';
import { AuditService } from './application/services/audit.service';
import { AuditController } from './infrastructure/api/audit.controller';
import { AuditControllerKafka } from './infrastructure/kafka/audit.controller.kafka';

@Module({
  controllers: [AuditController, AuditControllerKafka],
  providers: [
    {
      provide: ServiceToken.AUDIT_SERVICE,
      useClass: AuditService,
    },
    {
      provide: CommandToken.CREATE_AUDIT_LOG,
      useClass: CreateAuditLogCommand,
    },
    {
      provide: QueryToken.GET_AUDIT_LOGS,
      useClass: GetAuditLogsQuery,
    },
  ],
  exports: [ServiceToken.AUDIT_SERVICE],
})
export class AuditModule {}
