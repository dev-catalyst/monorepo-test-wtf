import { ApiProperty } from '@nestjs/swagger';

import { IsEnum, IsOptional, IsUUID } from 'class-validator';

import { ShutdownLevel } from '../../../domain/enums/shutdown-level.enum';

export class LiftShutdownDto {
  @ApiProperty({
    description: 'Shutdown level',
    enum: ShutdownLevel,
    example: ShutdownLevel.GAME,
  })
  @IsEnum(ShutdownLevel)
  level!: ShutdownLevel;

  @ApiProperty({
    description: 'Game ID (required for GAME and GAME_MERCHANT levels)',
    required: false,
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  gameId?: string;

  @ApiProperty({
    description: 'Merchant ID (required for MERCHANT and GAME_MERCHANT levels)',
    required: false,
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsOptional()
  @IsUUID()
  merchantId?: string;
}
