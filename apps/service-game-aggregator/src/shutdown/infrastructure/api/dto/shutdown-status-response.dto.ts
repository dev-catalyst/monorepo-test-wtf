import { ApiProperty } from '@nestjs/swagger';

import { ShutdownLevel } from '../../../domain/enums/shutdown-level.enum';

export class ShutdownStatusResponse {
  @ApiProperty({
    description: 'Whether shutdown is active',
    example: true,
  })
  isShutdown!: boolean;

  @ApiProperty({
    description: 'Shutdown level if active',
    enum: ShutdownLevel,
    required: false,
  })
  level?: ShutdownLevel;

  @ApiProperty({
    description: 'Reason for shutdown',
    required: false,
  })
  reason?: string;
}
