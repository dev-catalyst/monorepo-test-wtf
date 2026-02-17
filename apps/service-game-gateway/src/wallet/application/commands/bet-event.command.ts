import { Inject, Injectable, Scope } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';
import { randomUUID } from 'crypto';

import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import type { IMathModelService } from '../../../game-round/application/boundaries/math-model.interface';
import {
  GameEventType,
  GameRoundStatus,
} from '../../../game-round/domain/enums/game-round.enum';

export class BetEventCommandInput {
  @ApiProperty({
    description: 'Round ID',
    type: String,
    example: 'round-xyz789',
  })
  @IsString({ message: 'Round ID must be a valid string' })
  @IsNotEmpty({ message: 'Round ID is required' })
  round_id!: string;

  @ApiProperty({
    description: 'Event type',
    type: String,
    enum: GameEventType,
    example: GameEventType.FLUSH_EVENT,
  })
  @IsString({ message: 'Event type must be a valid string' })
  @IsNotEmpty({ message: 'Event type is required' })
  event_type!: string;

  @ApiPropertyOptional({
    description: 'Additional event data',
    type: Object,
  })
  @IsOptional()
  @IsObject({ message: 'Data must be a valid object' })
  data?: Record<string, unknown>;

  @ApiProperty({
    description:
      'Encoded session hash to authenticate. This is the encrypted session token.',
    type: String,
    example: 'a1b2c3d4e5f6...',
  })
  @IsString({ message: 'Session hash must be a valid string' })
  @IsNotEmpty({ message: 'Session hash is required' })
  hash!: string;
}

export class GameResultOutput {
  @ApiProperty({
    description: 'Outcome name from the math model',
    type: String,
    example: 'Win 7',
  })
  outcome!: string;

  @ApiProperty({
    description: 'Result slot index',
    type: Number,
    example: 7,
  })
  result!: number;

  @ApiProperty({
    description: 'Multiplier for the result',
    type: Number,
    example: 1.5,
  })
  multiplier!: number;
}

export class BetEventCommandOutput {
  @ApiProperty({
    description: 'Event ID',
    type: String,
    example: 'evt-123456',
  })
  event_id!: string;

  @ApiProperty({
    description: 'Round ID',
    type: String,
    example: 'round-xyz789',
  })
  round_id!: string;

  @ApiProperty({
    description: 'Event type',
    type: String,
    example: 'PLINKO_DROP',
  })
  event_type!: string;

  @ApiProperty({
    description: 'Event timestamp',
    type: String,
    example: '2024-01-15T12:00:00.000Z',
  })
  timestamp!: string;

  @ApiProperty({
    description: 'Whether the round is closed and ready for settlement',
    type: Boolean,
    example: true,
  })
  is_round_closed!: boolean;

  @ApiPropertyOptional({
    description: 'Round results from the math model',
    type: GameResultOutput,
  })
  round_results?: GameResultOutput;
}

export interface IBetEventCommand {
  execute(input: BetEventCommandInput): Promise<BetEventCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class BetEventCommand
  extends Command<BetEventCommandInput, BetEventCommandOutput>
  implements IBetEventCommand
{
  private static readonly ALLOWED_STATUSES: GameRoundStatus[] = [
    GameRoundStatus.WAGERED,
  ];

  constructor(
    @Inject(ServiceToken.MATH_MODEL)
    private readonly _mathModelService: IMathModelService,
  ) {
    super();
  }

  protected async implementation(): Promise<BetEventCommandOutput> {
    const { round_id, event_type, data } = this._input;

    // Fetch round by round_id
    const gameRound = await this._dbContext.gameRoundRepository.get({
      gameRoundId: round_id,
    });

    // Validate round exists
    if (!gameRound) {
      throw new BusinessLogicException(
        ApiErrorCode.ROUND_NOT_FOUND,
        'Round not found',
        `No round found with ID: ${round_id}`,
      );
    }

    // Validate round status allows events
    if (!BetEventCommand.ALLOWED_STATUSES.includes(gameRound.status)) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Invalid round status',
        `Round ${round_id} is in ${gameRound.status} status, expected one of: ${BetEventCommand.ALLOWED_STATUSES.join(', ')}`,
      );
    }

    // Compute game result via math model adapter (routes by event_type)
    const gameResult = this._mathModelService.computeResult(
      event_type,
      gameRound.betAmount,
      data,
    );

    const winAmount = gameRound.betAmount * gameResult.multiplier;

    await this._dbContext.gameRoundRepository.update({
      gameRoundId: round_id,
      winAmount,
      isRoundClosed: true,
    });

    return {
      event_id: randomUUID(),
      round_id,
      event_type,
      timestamp: new Date().toISOString(),
      is_round_closed: true,
      round_results: {
        outcome: gameResult.outcome,
        result: gameResult.result,
        multiplier: gameResult.multiplier,
      },
    };
  }
}
