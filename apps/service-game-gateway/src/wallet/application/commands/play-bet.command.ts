import { Inject, Injectable, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

import {
  ApiErrorCode,
  BusinessLogicException,
  type IHttpService,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import {
  BetRequest,
  BetResponse,
} from '../../domain/types/round-event.interface';

export class PlayBetCommandInput {
  @ApiProperty({
    description: 'Game session ID',
    type: String,
    example: 'session-abc123',
  })
  @IsString({ message: 'Session ID must be a valid string' })
  @IsNotEmpty({ message: 'Session ID is required' })
  session_id: string;

  @ApiProperty({
    description: 'Bet amount',
    type: Number,
    example: 50,
    minimum: 0.01,
  })
  @IsNumber({}, { message: 'Bet amount must be a valid number' })
  @Min(0.01, { message: 'Bet amount must be greater than zero' })
  amount: number;
}

export class PlayBetCommandOutput {
  @ApiProperty({
    description: 'Player balance after bet',
    type: Number,
    example: 9950,
  })
  balance: number;

  @ApiProperty({
    description: 'Transaction ID for this bet',
    type: String,
    example: 'tx-123456',
  })
  transaction_id: string;

  @ApiProperty({
    description: 'Round ID for this bet',
    type: String,
    example: 'round-123456',
  })
  round_id: string;

  @ApiProperty({
    description: 'Error details (if failed)',
    type: Object,
    required: false,
  })
  error?: {
    code: string;
    description: string;
  };
}

export interface IPlayBetCommand {
  execute(input: PlayBetCommandInput): Promise<PlayBetCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class PlayBetCommand
  extends Command<PlayBetCommandInput, PlayBetCommandOutput>
  implements IPlayBetCommand
{
  constructor(
    @Inject(DIToken.HTTP_SERVICE)
    private readonly _httpService: IHttpService,
    private readonly _configService: ConfigService,
  ) {
    super();
  }

  protected async implementation(): Promise<PlayBetCommandOutput> {
    const { session_id, amount } = this._input;

    // TODO: Generate round ID once round table is ready
    // For now, round_id will be undefined and aggregator will handle it
    const roundId = undefined;

    // Prepare request to aggregator
    const gameAggregatorUrl = this._configService.getOrThrow<string>(
      'GAME_AGGREGATOR_URL',
    );

    const request: BetRequest = {
      action: 'BET',
      amount,
      session_id,
      round_id: roundId,
    };

    try {
      const response = (
        (await this._httpService.post<BetResponse>(
          gameAggregatorUrl,
          request,
        )) as any
      ).data;

      // Validate response structure
      if (!response || typeof response !== 'object') {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          'Invalid response format from game integration service',
          'Response is not a valid object',
        );
      }

      // Check for error in response
      if (response.status === 'error' || response.error_code) {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          `Game aggregator service error: ${response.error_description || 'Unknown error'}`,
          `Error code: ${response.error_code || 'UNKNOWN'}`,
        );
      }

      // Success response
      return {
        balance: response.data.balance || 0,
        transaction_id: response.data.transaction_id || '',
        round_id: response.data.round_id || '',
      };
    } catch (error) {
      if (error instanceof BusinessLogicException) {
        throw error;
      }

      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        'Failed to get balance from game aggregator service',
        `HTTP request failed: ${(error as Error).message}`,
      );
    }
  }
}
