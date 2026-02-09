import { ApiProperty } from '@nestjs/swagger';

import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

import { ShutdownLevel } from '../../../domain/enums/shutdown-level.enum';

export class TriggerShutdownDto {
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

  @ApiProperty({
    description: 'Reason for shutdown',
    example: 'Critical bug detected in game logic',
  })
  @IsString()
  @MinLength(10)
  @MaxLength(500)
  reason!: string;

  @ApiProperty({
    description: 'Confirmation required for system-wide shutdown',
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  confirmSystemShutdown?: boolean;

  @ApiProperty({
    description: 'Auto-refund pending bets',
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  refundPendingBets?: boolean;
}
