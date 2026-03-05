import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

import { CommandToken, QueryToken } from '../../../common/di-tokens';
import { AdminGuard } from '../../../common/infrastructure/guards/admin.guard';
import {
  type ILiftShutdownCommand,
  LiftShutdownCommandInput,
  LiftShutdownCommandOutput,
} from '../../application/commands/lift-shutdown.command';
import {
  type ITriggerShutdownCommand,
  TriggerShutdownCommandInput,
  TriggerShutdownCommandOutput,
} from '../../application/commands/trigger-shutdown.command';
import type {
  GetActiveShutdownsQueryOutput,
  IGetActiveShutdownsQuery,
} from '../../application/queries/get-active-shutdowns.query';
import {
  GetShutdownHistoryQueryInput,
  type GetShutdownHistoryQueryOutput,
  type IGetShutdownHistoryQuery,
} from '../../application/queries/get-shutdown-history.query';
import {
  type GetShutdownReportQueryOutput,
  type IGetShutdownReportQuery,
} from '../../application/queries/get-shutdown-report.query';
import {
  GetShutdownStatusQueryInput,
  type GetShutdownStatusQueryOutput,
  type IGetShutdownStatusQuery,
} from '../../application/queries/get-shutdown-status.query';

@Controller('shutdowns')
@UseGuards(AdminGuard)
export class ShutdownController {
  constructor(
    @Inject(CommandToken.TRIGGER_SHUTDOWN)
    private readonly _triggerShutdownCommand: ITriggerShutdownCommand,
    @Inject(CommandToken.LIFT_SHUTDOWN)
    private readonly _liftCommand: ILiftShutdownCommand,
    @Inject(QueryToken.GET_SHUTDOWN_STATUS)
    private readonly _getStatusQuery: IGetShutdownStatusQuery,
    @Inject(QueryToken.GET_ACTIVE_SHUTDOWNS)
    private readonly _getActiveQuery: IGetActiveShutdownsQuery,
    @Inject(QueryToken.GET_SHUTDOWN_HISTORY)
    private readonly _getHistoryQuery: IGetShutdownHistoryQuery,
    @Inject(QueryToken.GET_SHUTDOWN_REPORT)
    private readonly _getReportQuery: IGetShutdownReportQuery,
  ) {}

  @Post()
  @ApiResponse({
    status: 201,
    description: 'Shutdown initiated successfully',
    type: TriggerShutdownCommandOutput,
  })
  async triggerShutdown(
    @Body() input: TriggerShutdownCommandInput,
    @Query('refundPendingBets') refundPendingBets?: string,
  ): Promise<TriggerShutdownCommandOutput> {
    return this._triggerShutdownCommand.execute({
      ...input,
      ...(typeof refundPendingBets === 'string' && {
        refundPendingBets: refundPendingBets === 'true',
      }),
    });
  }

  @Put()
  @ApiResponse({
    status: 200,
    description: 'Shutdown lifted successfully',
  })
  async liftShutdown(
    @Body() input: LiftShutdownCommandInput,
  ): Promise<LiftShutdownCommandOutput> {
    return this._liftCommand.execute(input);
  }

  @Get('status')
  @ApiResponse({
    status: 200,
    description: 'Shutdown status',
  })
  async getStatus(
    @Query() input: GetShutdownStatusQueryInput,
  ): Promise<GetShutdownStatusQueryOutput> {
    return this._getStatusQuery.execute(input);
  }

  @Get()
  @ApiResponse({
    status: 200,
    description: 'List of active shutdowns',
  })
  async getActiveShutdowns(): Promise<GetActiveShutdownsQueryOutput[]> {
    return this._getActiveQuery.execute();
  }

  @Get('history')
  @ApiResponse({
    status: 200,
    description: 'Shutdown history',
  })
  async getHistory(
    @Query() query: GetShutdownHistoryQueryInput,
  ): Promise<GetShutdownHistoryQueryOutput[]> {
    return this._getHistoryQuery.execute(query);
  }

  @Get(':shutdownId/report')
  @ApiResponse({
    status: 200,
    description: 'Shutdown audit report with affected transactions',
  })
  async getShutdownReport(
    @Param('shutdownId', ParseUUIDPipe) shutdownId: string,
  ): Promise<GetShutdownReportQueryOutput> {
    return this._getReportQuery.execute({ shutdownId });
  }
}
