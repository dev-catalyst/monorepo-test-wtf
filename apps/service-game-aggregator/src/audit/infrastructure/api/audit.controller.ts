import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { ActorType, AuditAction, ResourceType } from '@wtfstudios/common';

import { QueryToken } from '../../../common/di-tokens';
import { AdminGuard } from '../../../common/infrastructure/guards/admin.guard';
import {
  GetAuditLogsInput,
  type IGetAuditLogsQuery,
} from '../../application/queries/get-audit-logs.query';
import { Audit } from '../decorators/audit.decorator';

@Controller('admin/audit')
@UseGuards(AdminGuard)
export class AuditController {
  constructor(
    @Inject(QueryToken.GET_AUDIT_LOGS)
    private readonly _getAuditLogsQuery: IGetAuditLogsQuery,
  ) {}

  @Get()
  @Audit({
    action: AuditAction.AUDIT_LOGS_VIEWED,
    resourceType: ResourceType.AUDIT_LOG,
    actorType: ActorType.ADMIN,
  })
  @ApiResponse({
    status: 200,
    description: 'Paginated audit log entries',
  })
  async getAuditLogs(@Query() input: GetAuditLogsInput) {
    return this._getAuditLogsQuery.execute(input);
  }
}
