import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { QueryToken } from '../../../common/di-tokens';
import { AdminGuard } from '../../../common/infrastructure/guards/admin.guard';
import {
  GetAuditLogsInput,
  type IGetAuditLogsQuery,
} from '../../application/queries/get-audit-logs.query';

@Controller('admin/audit')
@UseGuards(AdminGuard)
export class AuditController {
  constructor(
    @Inject(QueryToken.GET_AUDIT_LOGS)
    private readonly _getAuditLogsQuery: IGetAuditLogsQuery,
  ) {}

  @Get()
  @ApiResponse({
    status: 200,
    description: 'Paginated audit log entries',
  })
  async getAuditLogs(@Query() input: GetAuditLogsInput) {
    return this._getAuditLogsQuery.execute(input);
  }
}
