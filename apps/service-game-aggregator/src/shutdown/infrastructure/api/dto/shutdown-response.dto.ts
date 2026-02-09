import { ApiProperty } from '@nestjs/swagger';

import { ShutdownState } from '../../../domain/entities/shutdown-state.entity';

export class ShutdownResponse {
  @ApiProperty({
    description: 'Operation success status',
    example: true,
  })
  success!: boolean;

  @ApiProperty({
    description: 'Shutdown state details',
    type: () => ShutdownState,
  })
  shutdown!: ShutdownState;
}
