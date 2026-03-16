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
  AuthFailureTrackerService,
  BlockRecord,
  FailureRecord,
} from '@wtfstudios/common';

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
  @ApiOperation({ summary: 'List all currently blocked identifiers' })
  @ApiResponse({ status: 200 })
  async getBlockedIdentifiers(): Promise<
    Array<{ identifier: string; record: BlockRecord }>
  > {
    return this._authTracker.getBlockedIdentifiers();
  }

  @Post('unblock/:identifier')
  @ApiOperation({ summary: 'Manually unblock an identifier' })
  @ApiResponse({ status: 200 })
  async unblock(
    @Param('identifier') identifier: string,
  ): Promise<{ message: string }> {
    await this._authTracker.unblock(identifier);
    return { message: `Identifier '${identifier}' has been unblocked.` };
  }

  @Get('failures/:identifier')
  @ApiOperation({ summary: 'Get failure history for an identifier' })
  @ApiResponse({ status: 200 })
  async getFailureHistory(
    @Param('identifier') identifier: string,
  ): Promise<FailureRecord[]> {
    return this._authTracker.getFailureHistory(identifier);
  }
}
