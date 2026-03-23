import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsDateString, IsOptional, IsString, IsUUID } from 'class-validator';

import {
  PaginationQueryInput,
  PaginationQueryOutput,
  Query,
} from '../../../common/application/query.interface';

export class GetAuditLogsInput extends PaginationQueryInput {
  @ApiProperty({ description: 'Filter by service name', required: false })
  @IsOptional()
  @IsString()
  service?: string;

  @ApiProperty({ description: 'Filter by action', required: false })
  @IsOptional()
  @IsString()
  action?: string;

  @ApiProperty({
    description: 'Filter by actor type (PLAYER, MERCHANT, SYSTEM, ADMIN)',
    required: false,
  })
  @IsOptional()
  @IsString()
  actorType?: string;

  @ApiProperty({ description: 'Filter by actor ID', required: false })
  @IsOptional()
  @IsString()
  actorId?: string;

  @ApiProperty({
    description:
      'Filter by resource type (TRANSACTION, SESSION, ROUND, GAME, MERCHANT, SHUTDOWN)',
    required: false,
  })
  @IsOptional()
  @IsString()
  resourceType?: string;

  @ApiProperty({ description: 'Filter by resource ID', required: false })
  @IsOptional()
  @IsString()
  resourceId?: string;

  @ApiProperty({ description: 'Filter by merchant ID', required: false })
  @IsOptional()
  @IsUUID()
  merchantId?: string;

  @ApiProperty({ description: 'Filter by session ID', required: false })
  @IsOptional()
  @IsUUID()
  sessionId?: string;

  @ApiProperty({ description: 'Filter by request ID', required: false })
  @IsOptional()
  @IsString()
  requestId?: string;

  @ApiProperty({
    description: 'Filter by status (SUCCESS, FAILURE)',
    required: false,
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiProperty({ description: 'Filter from date (ISO 8601)', required: false })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiProperty({ description: 'Filter to date (ISO 8601)', required: false })
  @IsOptional()
  @IsDateString()
  endDate?: string;
}

export class AuditLogOutput {
  id!: string;
  timestamp!: Date;
  service!: string;
  action!: string;
  actorType!: string;
  actorId!: string;
  resourceType!: string;
  resourceId!: string;
  merchantId?: string;
  sessionId?: string;
  beforeState?: Record<string, unknown>;
  afterState?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  requestId?: string;
  durationMs?: number;
  status!: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface IGetAuditLogsQuery {
  execute(
    input: GetAuditLogsInput,
  ): Promise<PaginationQueryOutput<AuditLogOutput>>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetAuditLogsQuery
  extends Query<GetAuditLogsInput, PaginationQueryOutput<AuditLogOutput>>
  implements IGetAuditLogsQuery
{
  protected async implementation(): Promise<
    PaginationQueryOutput<AuditLogOutput>
  > {
    const {
      page,
      pageSize,
      service,
      action,
      actorType,
      actorId,
      resourceType,
      resourceId,
      merchantId,
      sessionId,
      requestId,
      status,
      startDate,
      endDate,
    } = this._input;

    const result = await this._dbContext.auditLogRepository.findWithFilters(
      {
        service,
        action,
        actorType,
        actorId,
        resourceType,
        resourceId,
        merchantId,
        sessionId,
        requestId,
        status,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
      },
      { page, pageSize },
    );

    return {
      items: result.items.map((item) => ({
        id: item.id,
        timestamp: item.timestamp,
        service: item.service,
        action: item.action,
        actorType: item.actorType,
        actorId: item.actorId,
        resourceType: item.resourceType,
        resourceId: item.resourceId,
        merchantId: item.merchantId,
        sessionId: item.sessionId,
        beforeState: item.beforeState,
        afterState: item.afterState,
        metadata: item.metadata,
        ipAddress: item.ipAddress,
        requestId: item.requestId,
        durationMs: item.durationMs,
        status: item.status,
        errorCode: item.errorCode,
        errorMessage: item.errorMessage,
      })),
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
    };
  }
}
