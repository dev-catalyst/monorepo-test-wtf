import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsBoolean, IsEnum, IsOptional, IsUUID } from 'class-validator';

import { Query } from '../../../common/application/query.interface';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

export class GetShutdownHistoryQueryInput {
  @ApiProperty({
    description: 'Filter by shutdown level',
    enum: ShutdownLevel,
    required: false,
  })
  @IsOptional()
  @IsEnum(ShutdownLevel)
  level?: ShutdownLevel;

  @ApiProperty({
    description: 'Filter by game ID',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  gameId?: string;

  @ApiProperty({
    description: 'Filter by merchant ID',
    required: false,
  })
  @IsOptional()
  @IsUUID()
  merchantId?: string;

  @ApiProperty({
    description: 'Filter by active status',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class GetShutdownHistoryQueryOutput {
  shutdownId!: string;
  level!: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  isActive!: boolean;
  reason!: string;
}

export interface IGetShutdownHistoryQuery {
  execute(
    input: GetShutdownHistoryQueryInput,
  ): Promise<GetShutdownHistoryQueryOutput[]>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetShutdownHistoryQuery
  extends Query<GetShutdownHistoryQueryInput, GetShutdownHistoryQueryOutput[]>
  implements IGetShutdownHistoryQuery
{
  constructor() {
    super();
  }

  protected async implementation(): Promise<GetShutdownHistoryQueryOutput[]> {
    const shutdowns = await this._dbContext.shutdownRepository.findHistory(
      this._input,
    );
    return shutdowns.map((s) => ({
      shutdownId: s.shutdownId,
      level: s.level,
      gameId: s.gameId,
      merchantId: s.merchantId,
      isActive: s.isActive,
      reason: s.reason,
    }));
  }
}
