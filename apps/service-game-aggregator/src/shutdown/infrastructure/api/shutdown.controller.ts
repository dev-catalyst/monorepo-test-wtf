import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminUser } from '../../../common/infrastructure/decorators/admin-user.decorator';
import type { AdminUserContext } from '../../../common/infrastructure/decorators/admin-user.decorator';
import { AdminGuard } from '../../../common/infrastructure/guards/admin.guard';
import { ShutdownService } from '../../application/services/shutdown.service';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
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
  constructor(private readonly shutdownService: ShutdownService) {}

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
    // Require confirmation for system-wide shutdown
    if (dto.level === ShutdownLevel.SYSTEM && !dto.confirmSystemShutdown) {
      throw new BadRequestException(
        'System-wide shutdown requires confirmSystemShutdown=true',
      );
    }

    const result = await this.shutdownService.trigger({
      level: dto.level,
      gameId: dto.gameId,
      merchantId: dto.merchantId,
      reason: dto.reason,
      initiatedBy: admin.userId,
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
    const result = await this.shutdownService.lift({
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
    const status = await this.shutdownService.getStatus(
      query.gameId,
      query.merchantId,
    );

    return status as ShutdownStatusResponse;
  }

  @Get('active')
  @ApiResponse({
    status: 200,
    description: 'List of active shutdowns',
    type: [ShutdownState],
  })
  async getActiveShutdowns(): Promise<ShutdownState[]> {
    return this.shutdownService.getAllActive();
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
    return this.shutdownService.getHistory(query);
  }
}
