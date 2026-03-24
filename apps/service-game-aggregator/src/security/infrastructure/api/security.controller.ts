import {
  Controller,
  Get,
  Inject,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import {
  ActorType,
  AuditAction,
  AuthFailureTrackerService,
  BlockRecord,
  FailureRecord,
  ResourceType,
} from '@wtfstudios/common';

import { Audit } from '../../../audit/infrastructure/decorators/audit.decorator';
import { ServiceToken } from '../../../common/di-tokens';
import { AdminGuard } from '../../../common/infrastructure/guards/admin.guard';

@ApiTags('Admin / Security')
@Controller('admin/security')
@UseGuards(AdminGuard)
export class SecurityController {
  constructor(
    @Inject(ServiceToken.AUTH_FAILURE_TRACKER)
    private readonly _authTracker: AuthFailureTrackerService,
  ) {}

  @Get('blocked')
  @Audit({
    action: AuditAction.SECURITY_BLOCKED_LIST_VIEWED,
    resourceType: ResourceType.SECURITY,
    actorType: ActorType.ADMIN,
  })
  @ApiOperation({ summary: 'List all currently blocked identifiers' })
  @ApiResponse({ status: 200 })
  async getBlockedIdentifiers(): Promise<
    Array<{ identifier: string; record: BlockRecord }>
  > {
    return this._authTracker.getBlockedIdentifiers();
  }

  @Post('unblock/:identifier')
  @Audit({
    action: AuditAction.SECURITY_IDENTIFIER_UNBLOCKED,
    resourceType: ResourceType.SECURITY,
    actorType: ActorType.ADMIN,
    extractResourceId: (req) => req.params['identifier'],
  })
  @ApiOperation({ summary: 'Manually unblock an identifier' })
  @ApiResponse({ status: 200 })
  async unblock(
    @Param('identifier') identifier: string,
  ): Promise<{ message: string }> {
    await this._authTracker.unblock(identifier);
    return { message: `Identifier '${identifier}' has been unblocked.` };
  }

  @Get('failures/:identifier')
  @Audit({
    action: AuditAction.SECURITY_FAILURE_HISTORY_VIEWED,
    resourceType: ResourceType.SECURITY,
    actorType: ActorType.ADMIN,
    extractResourceId: (req) => req.params['identifier'],
  })
  @ApiOperation({ summary: 'Get failure history for an identifier' })
  @ApiResponse({ status: 200 })
  async getFailureHistory(
    @Param('identifier') identifier: string,
  ): Promise<FailureRecord[]> {
    return this._authTracker.getFailureHistory(identifier);
  }
}
