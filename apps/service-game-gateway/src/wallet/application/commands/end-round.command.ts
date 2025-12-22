import { Inject, Injectable, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import {
  ApiErrorCode,
  BusinessLogicException,
  type IHttpService,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import {
  WinRequest,
  WinResponse,
} from '../../domain/types/round-event.interface';

export class EndRoundCommandInput {
  @ApiProperty({
    description: 'Game session ID',
    type: String,
    example: 'session-abc123',
  })
  @IsString({ message: 'Session ID must be a valid string' })
  @IsNotEmpty({ message: 'Session ID is required' })
  session_id: string;

  @ApiProperty({
    description: 'Round ID',
    type: String,
    required: false,
    example: 'round-xyz789',
  })
  @IsString({ message: 'Round ID must be a valid string' })
  round_id: string;
}

export class EndRoundCommandOutput {
  @ApiProperty({
    description: 'Player balance after round completion',
    type: Number,
    example: 10050,
  })
  balance: number;

  @ApiProperty({
    description: 'Transaction ID for this event',
    type: String,
    example: 'tx-123456',
  })
  transaction_id: string;

  @ApiProperty({
    description: 'Round ID that was completed',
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

export interface IEndRoundCommand {
  execute(input: EndRoundCommandInput): Promise<EndRoundCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class EndRoundCommand
  extends Command<EndRoundCommandInput, EndRoundCommandOutput>
  implements IEndRoundCommand
{
  constructor(
    @Inject(DIToken.HTTP_SERVICE)
    private readonly _httpService: IHttpService,
    private readonly _configService: ConfigService,
  ) {
    super();
  }

  protected async implementation(): Promise<EndRoundCommandOutput> {
    const { session_id, round_id } = this._input;

    // TODO: Fetch round details from round table once it's ready
    // Query: SELECT amount, status FROM rounds WHERE round_id = ?
    // The round table should store the win amount and round metadata
    const amount = 0;

    // Prepare request to aggregator
    const gameAggregatorUrl = this._configService.getOrThrow<string>(
      'GAME_AGGREGATOR_URL',
    );

    const request: WinRequest = {
      action: 'WIN',
      amount,
      session_id,
      round_id,
    };

    try {
      const response = (
        (await this._httpService.post<WinResponse>(
          gameAggregatorUrl,
          request,
        )) as any
      ).data;

      // Validate response structure
      if (!response || typeof response !== 'object') {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          'Invalid response format from game aggregator service',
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
        'Failed to end round in game aggregator service',
        `HTTP request failed: ${(error as Error).message}`,
      );
    }
  }
}
