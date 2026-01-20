import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import { ApiErrorCode, ValidationException } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { GameRoundStatus } from '../../domain/enums/game-round.enum';

export class StartGameCommandInput {
  @ApiProperty({
    description: 'Merchant ID',
    type: String,
  })
  @IsString({ message: 'Merchant ID must be a valid string' })
  @IsNotEmpty({ message: 'Merchant ID is required' })
  merchantId!: string;

  @ApiProperty({
    description: 'Game ID',
    type: String,
  })
  @IsString({ message: 'Game ID must be a valid string' })
  @IsNotEmpty({ message: 'Game ID is required' })
  gameId!: string;

  @ApiProperty({
    description: 'User ID',
    type: String,
  })
  @IsString({ message: 'User ID must be a valid string' })
  @IsNotEmpty({ message: 'User ID is required' })
  userId!: string;

  @ApiProperty({
    description: 'Session ID',
    type: String,
  })
  @IsString({ message: 'Session ID must be a valid string' })
  @IsNotEmpty({ message: 'Session ID is required' })
  sessionId!: string;

  @ApiProperty({
    description: 'Round ID',
    type: String,
  })
  @IsString({ message: 'Round ID must be a valid string' })
  @IsNotEmpty({ message: 'Round ID is required' })
  roundId!: string;
}

export class StartGameCommandOutput {
  @ApiProperty({
    description: 'Round ID',
    type: String,
  })
  id!: string;

  @ApiProperty({
    description: 'Game status',
  })
  status!: GameRoundStatus;

  @ApiProperty({
    description: 'Update timestamp',
    type: Date,
  })
  updatedAt!: Date;
}

export interface IStartGameCommand {
  execute(input: StartGameCommandInput): Promise<StartGameCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class StartGameCommand
  extends Command<StartGameCommandInput, StartGameCommandOutput>
  implements IStartGameCommand
{
  protected async implementation(): Promise<StartGameCommandOutput> {
    const { roundId } = this._input;

    // Validate round ID
    if (!roundId || roundId.trim() === '') {
      throw new ValidationException('Invalid Round ID', [
        {
          field: 'roundId',
          message: 'Round ID cannot be empty',
          code: ApiErrorCode.INVALID_REQUEST_FORMAT,
        },
      ]);
    }

    // Update game status from Created to Started
    const updated = await this._dbContext.gameRoundRepository.updateStatus(
      roundId,
      GameRoundStatus.CREATED,
      GameRoundStatus.STARTED,
    );

    return {
      id: updated.id,
      status: updated.status,
      updatedAt: updated.updatedAt,
    };
  }
}
