import { ApiProperty } from '@nestjs/swagger';

import { IsOptional, IsUUID } from 'class-validator';

export class ShutdownStatusQueryDto {
  @ApiProperty({
    description: 'Game ID to check shutdown status',
    required: false,
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsOptional()
  @IsUUID()
  gameId?: string;

  @ApiProperty({
    description: 'Merchant ID to check shutdown status',
    required: false,
    example: '123e4567-e89b-12d3-a456-426614174001',
  })
  @IsOptional()
  @IsUUID()
  merchantId?: string;
}
