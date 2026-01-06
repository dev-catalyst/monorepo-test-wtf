import { Inject, Injectable, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

import {
  ApiErrorCode,
  BusinessLogicException,
  type IHttpService,
  SecurityService,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import { GameRound } from '../../../game-round/domain/entities/game-round.entity';
import { GameRoundStatus } from '../../../game-round/domain/enums/game-round.enum';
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

  @ApiProperty({
    description:
      'Encoded session hash to authenticate. This is the encrypted session token.',
    type: String,
    example: 'a1b2c3d4e5f6...',
  })
  @IsString({ message: 'Session hash must be a valid string' })
  @IsNotEmpty({ message: 'Session hash is required' })
  hash: string;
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
    private readonly _securityService: SecurityService,
  ) {
    super();
  }

  protected async implementation(): Promise<PlayBetCommandOutput> {
    const { session_id, amount, hash } = this._input;

    let gameRound: GameRound;

    try {
      const { currency, game_id, merchant_id, player_id } = JSON.parse(
        this._securityService.decrypt(hash),
      );

      gameRound = new GameRound({
        currency,
        gameId: game_id,
        merchantId: merchant_id,
        playerId: player_id,
        sessionId: session_id,
        betAmount: amount,
      });
    } catch {
      throw new BusinessLogicException(
        ApiErrorCode.GAME_SESSION_INVALID,
        'Invalid or tampered session hash',
        'The provided session hash is invalid or has been tampered with',
      );
    }

    gameRound = await this._dbContext.gameRoundRepository.create(gameRound);

    // Prepare request to aggregator
    const gameAggregatorUrl = this._configService.getOrThrow<string>(
      'GAME_AGGREGATOR_URL',
    );

    const request: BetRequest = {
      action: 'BET',
      amount,
      session_id,
      round_id: gameRound.gameRoundId,
    };

    try {
      const response = await this._httpService.post<BetResponse>(
        gameAggregatorUrl,
        request,
      );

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

      await this._dbContext.gameRoundRepository.update({
        gameRoundId: gameRound.gameRoundId,
        status: GameRoundStatus.WAGERED,
      });

      // Success response
      return {
        balance: response.balance || 0,
        transaction_id: response.transaction_id || '',
        round_id: gameRound.gameRoundId,
      };
    } catch (error) {
      console.log(
        '[PlayBetCommand] Error communicating with game aggregator:',
        error,
      );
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
