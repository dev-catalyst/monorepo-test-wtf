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
import { DIToken, ServiceToken } from '../../../common/di-tokens';
import type { ISessionContext } from '../../../common/infrastructure/services/session-context.service';
import { GameRoundStatus } from '../../../game-round/domain/enums/game-round.enum';
import {
  WinRequest,
  WinResponse,
} from '../../domain/types/round-event.interface';
import { type IBalanceStateService } from '../services/balance-state-service.interface';

export class EndRoundCommandInput {
  @ApiProperty({
    description: 'Round ID',
    type: String,
    example: 'round-xyz789',
  })
  @IsString({ message: 'Round ID must be a valid string' })
  @IsNotEmpty({ message: 'Round ID is required' })
  round_id!: string;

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

export class EndRoundCommandOutput {
  @ApiProperty({
    description: 'Player balance after round completion',
    type: Number,
    example: 10050,
  })
  balance!: number;

  @ApiProperty({
    description: 'Transaction ID for this event',
    type: String,
    example: 'tx-123456',
  })
  transaction_id!: string;

  @ApiProperty({
    description: 'Round ID that was completed',
    type: String,
    example: 'round-123456',
  })
  round_id!: string;

  @ApiProperty({
    description: 'Win amount credited to player',
    type: Number,
    example: 100,
  })
  win_amount!: number;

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
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
    @Inject(ServiceToken.BALANCE_STATE_SERVICE)
    private readonly _balanceCache: IBalanceStateService,
  ) {
    super();
  }

  protected async implementation(): Promise<EndRoundCommandOutput> {
    const { round_id } = this._input;
    const { sessionId } = this._sessionContext;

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

    // Validate round is in correct status
    if (gameRound.status !== GameRoundStatus.WAGERED) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Invalid round status',
        `Round ${round_id} is in ${gameRound.status} status, expected ${GameRoundStatus.WAGERED}`,
      );
    }

    // Validate session matches
    if (gameRound.sessionId !== sessionId) {
      throw new BusinessLogicException(
        ApiErrorCode.SESSION_MISMATCH,
        'Session mismatch',
        `Round ${round_id} does not belong to session ${sessionId}`,
      );
    }

    // Prepare request to aggregator
    const gameAggregatorUrl = this._configService.getOrThrow<string>(
      'GAME_AGGREGATOR_URL',
    );

    const request: WinRequest = {
      action: 'WIN',
      amount: gameRound.winAmount,
      session_id: sessionId,
      round_id,
    };

    try {
      const response = await this._httpService.post<WinResponse>(
        gameAggregatorUrl,
        request,
      );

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
        const errorCode = response.error_code || 'UNKNOWN';
        const errorDescription =
          response.error_description || 'Unknown error from merchant';

        switch (errorCode) {
          case 'INSUFFICIENT_FUNDS':
            throw new BusinessLogicException(
              ApiErrorCode.INSUFFICIENT_BALANCE,
              'Insufficient balance to complete round',
              errorDescription,
            );

          case 'PLAYER_BLOCKED':
            throw new BusinessLogicException(
              ApiErrorCode.PLAYER_BLOCKED,
              'Player is blocked or restricted',
              errorDescription,
            );

          case 'INTERNAL_ERROR':
            throw new BusinessLogicException(
              ApiErrorCode.BET_REJECTED_BY_MERCHANT,
              'Round completion rejected by merchant',
              `Merchant error: ${errorDescription}`,
            );

          default:
            throw new BusinessLogicException(
              ApiErrorCode.BET_REJECTED_BY_MERCHANT,
              'Round completion rejected by merchant',
              `Error code: ${errorCode}, ${errorDescription}`,
            );
        }
      }

      // Update round status to COMPLETED
      await this._dbContext.gameRoundRepository.update({
        gameRoundId: round_id,
        status: GameRoundStatus.COMPLETED,
      });

      const balance = response.balance || 0;

      // Populate balance cache with fresh value from aggregator
      const { currency, merchantId, playerId } = this._sessionContext;
      await this._balanceCache.setBalance(
        playerId,
        merchantId,
        currency,
        balance,
      );

      // Success response
      return {
        balance,
        transaction_id: response.transaction_id || '',
        round_id: round_id,
        win_amount: gameRound.winAmount,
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
