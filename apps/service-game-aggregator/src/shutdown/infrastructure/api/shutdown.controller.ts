import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';

import { CommandToken, QueryToken } from '../../../common/di-tokens';
import { AdminUser } from '../../../common/infrastructure/decorators/admin-user.decorator';
import type { AdminUserContext } from '../../../common/infrastructure/decorators/admin-user.decorator';
import { AdminGuard } from '../../../common/infrastructure/guards/admin.guard';
import type { ILiftShutdownCommand } from '../../application/commands/lift-shutdown.command';
import type { ITriggerShutdownCommand } from '../../application/commands/trigger-shutdown.command';
import type { IGetActiveShutdownsQuery } from '../../application/queries/get-active-shutdowns.query';
import type { IGetShutdownHistoryQuery } from '../../application/queries/get-shutdown-history.query';
import type { IGetShutdownStatusQuery } from '../../application/queries/get-shutdown-status.query';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { LiftShutdownDto } from './dto/lift-shutdown.dto';
import { ShutdownHistoryQueryDto } from './dto/shutdown-history-query.dto';
import { ShutdownResponse } from './dto/shutdown-response.dto';
import { ShutdownStatusQueryDto } from './dto/shutdown-status-query.dto';
import { ShutdownStatusResponse } from './dto/shutdown-status-response.dto';
import { TriggerShutdownDto } from './dto/trigger-shutdown.dto';

@ApiTags('admin/shutdown')
@Controller('admin/shutdown')
@UseGuards(AdminGuard)
export class ShutdownController {
  constructor(
    @Inject(CommandToken.TRIGGER_SHUTDOWN)
    private readonly _triggerCommand: ITriggerShutdownCommand,
    @Inject(CommandToken.LIFT_SHUTDOWN)
    private readonly _liftCommand: ILiftShutdownCommand,
    @Inject(QueryToken.GET_SHUTDOWN_STATUS)
    private readonly _getStatusQuery: IGetShutdownStatusQuery,
    @Inject(QueryToken.GET_ACTIVE_SHUTDOWNS)
    private readonly _getActiveQuery: IGetActiveShutdownsQuery,
    @Inject(QueryToken.GET_SHUTDOWN_HISTORY)
    private readonly _getHistoryQuery: IGetShutdownHistoryQuery,
  ) {}

  @Post('trigger')
  @ApiResponse({
    status: 200,
    description: 'Shutdown triggered successfully',
    type: ShutdownResponse,
  })
  async triggerShutdown(
    @Body() dto: TriggerShutdownDto,
    @AdminUser() admin: AdminUserContext,
  ): Promise<ShutdownResponse> {
    const result = await this._triggerCommand.execute({
      level: dto.level,
      gameId: dto.gameId,
      merchantId: dto.merchantId,
      reason: dto.reason,
      initiatedBy: admin.userId,
      confirmSystemShutdown: dto.confirmSystemShutdown,
    });

    return {
      success: true,
      shutdown: result,
    };
  }

  @Post('lift')
  @ApiResponse({
    status: 200,
    description: 'Shutdown lifted successfully',
    type: ShutdownResponse,
  })
  async liftShutdown(
    @Body() dto: LiftShutdownDto,
    @AdminUser() admin: AdminUserContext,
  ): Promise<ShutdownResponse> {
    const result = await this._liftCommand.execute({
      level: dto.level,
      gameId: dto.gameId,
      merchantId: dto.merchantId,
      liftedBy: admin.userId,
    });

    return {
      success: true,
      shutdown: result,
    };
  }

  @Get('status')
  @ApiResponse({
    status: 200,
    description: 'Shutdown status',
    type: ShutdownStatusResponse,
  })
  async getStatus(
    @Query() query: ShutdownStatusQueryDto,
  ): Promise<ShutdownStatusResponse> {
    const status = await this._getStatusQuery.execute({
      gameId: query.gameId,
      merchantId: query.merchantId,
    });

    return status as ShutdownStatusResponse;
  }

  @Get('active')
  @ApiResponse({
    status: 200,
    description: 'List of active shutdowns',
    type: [ShutdownState],
  })
  async getActiveShutdowns(): Promise<ShutdownState[]> {
    return this._getActiveQuery.execute();
  }

  @Get('history')
  @ApiResponse({
    status: 200,
    description: 'Shutdown history',
    type: [ShutdownState],
  })
  async getHistory(
    @Query() query: ShutdownHistoryQueryDto,
  ): Promise<ShutdownState[]> {
    return this._getHistoryQuery.execute(query);
  }
}
