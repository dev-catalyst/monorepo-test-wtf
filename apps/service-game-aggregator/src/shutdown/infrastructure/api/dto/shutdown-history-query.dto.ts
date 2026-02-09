import { ApiProperty } from '@nestjs/swagger';

import { IsBoolean, IsEnum, IsOptional, IsUUID } from 'class-validator';

import { ShutdownLevel } from '../../../domain/enums/shutdown-level.enum';

export class ShutdownHistoryQueryDto {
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
