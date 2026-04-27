import { Inject, Injectable, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

import {
  AmountConverter,
  ApiErrorCode,
  BusinessLogicException,
  type IHttpService,
} from '@wtfstudios/common';
import { GameRoundStatus } from '@wtfstudios/game-client';

import { Command } from '../../../common/application/command.interface';
import { DIToken, MetricToken, ServiceToken } from '../../../common/di-tokens';
import { type ISessionContext } from '../../../common/infrastructure/services/session-context.service';
import { GameRound } from '../../../game-round/domain/entities/game-round.entity';
import {
  BetRequest,
  BetResponse,
} from '../../domain/types/round-event.interface';
import { type IBalanceStateService } from '../services/balance-state-service.interface';

export class PlayBetCommandInput {
  @ApiProperty({
    description: 'Bet amount',
    type: Number,
    example: 50,
    minimum: 0.01,
  })
  @IsNumber({}, { message: 'Bet amount must be a valid number' })
  @Min(0.01, { message: 'Bet amount must be greater than zero' })
  amount!: number;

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

export class PlayBetCommandOutput {
  @ApiProperty({
    description: 'Player balance after bet',
    type: Number,
    example: 9950,
  })
  balance!: number;

  @ApiProperty({
    description: 'Transaction ID for this bet',
    type: String,
    example: 'tx-123456',
  })
  transaction_id!: string;

  @ApiProperty({
    description: 'Round ID for this bet',
    type: String,
    example: 'round-123456',
  })
  round_id!: string;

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
  private _aggregatorResponse!: BetResponse;
  private _createdRoundId!: string;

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

  override async execute(
    input: PlayBetCommandInput,
  ): Promise<PlayBetCommandOutput> {
    // Phase 1: Pre-transaction — validate, create round, and call aggregator
    // outside the Prisma interactive transaction to avoid timeout on slow
    // HTTP calls.
    const { amount } = input;
    const { currency, gameId, merchantId, playerId, sessionId } =
      this._sessionContext;

    // Validate decimal precision (max 6 decimals for micro-unit conversion)
    if (!Number.isInteger(amount * 1_000_000)) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_PARAMETER_VALUE,
        'Invalid bet amount precision',
        'Bet amount cannot have more than 6 decimal places',
      );
    }

    // Validate amount is within safe conversion range
    try {
      AmountConverter.toAPI(amount);
    } catch (error) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_PARAMETER_VALUE,
        'Bet amount exceeds maximum allowed value',
        (error as Error).message,
      );
    }

    let gameRound = new GameRound({
      currency,
      gameId,
      merchantId,
      playerId,
      sessionId,
      betAmount: amount,
    });

    gameRound = await this._dbContext.gameRoundRepository.create(gameRound);
    this._metricsCollector.record({
      type: 'counter',
      name: MetricToken.ROUNDS_CREATED_TOTAL,
      labels: { game_id: gameId, merchant_id: merchantId },
    });

    try {
      const gameAggregatorUrl = this._configService.getOrThrow<string>(
        'GAME_AGGREGATOR_URL',
      );

      const request: BetRequest = {
        action: 'BET',
        amount,
        session_id: sessionId,
        round_id: gameRound.gameRoundId,
      };

      let response: BetResponse;
      try {
        response = await this._httpService.post<BetResponse>(
          gameAggregatorUrl,
          request,
        );
      } catch (error) {
        if (error instanceof BusinessLogicException) {
          throw error;
        }
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          'Failed to place bet due to communication error with game integration service',
          `HTTP request failed: ${(error as Error).message}`,
        );
      }

      if (!response || typeof response !== 'object') {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          'Invalid response format from game integration service',
          'Response is not a valid object',
        );
      }

      if (response.status === 'error' || response.error_code) {
        const errorCode = response.error_code || 'UNKNOWN';
        const errorDescription =
          response.error_description || 'Unknown error from merchant';

        switch (errorCode) {
          case 'INSUFFICIENT_FUNDS':
            throw new BusinessLogicException(
              ApiErrorCode.INSUFFICIENT_BALANCE,
              'Insufficient balance to place bet',
              `Required: ${amount}, ${errorDescription}`,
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
              'Bet rejected by merchant',
              `Merchant error: ${errorDescription}`,
            );

          default:
            throw new BusinessLogicException(
              ApiErrorCode.BET_REJECTED_BY_MERCHANT,
              'Bet rejected by merchant',
              `Error code: ${errorCode}, ${errorDescription}`,
            );
        }
      }

      // Store results for the transactional phase
      this._aggregatorResponse = response;
      this._createdRoundId = gameRound.gameRoundId;

      // Phase 2: Transaction — only fast DB operations run inside the tx
      return await super.execute(input);
    } catch (error) {
      // Drop Phase-1 ROUNDS_CREATED_TOTAL — failed bets must not count.
      this._metricsCollector.clear();

      const rawCode =
        error instanceof BusinessLogicException
          ? ((error.getResponse() as { error?: { code?: string } } | undefined)
              ?.error?.code ?? 'UNKNOWN')
          : 'UNKNOWN';
      const errorCode = (Object.values(ApiErrorCode) as string[]).includes(
        rawCode,
      )
        ? rawCode
        : 'UNKNOWN';

      this._metricsCollector.record({
        type: 'counter',
        name: MetricToken.BET_FAILURES_TOTAL,
        labels: {
          game_id: gameId,
          merchant_id: merchantId,
          error_code: errorCode,
        },
      });
      this._metricsCollector.flush();

      // Cancel the orphaned round before propagating the error
      await this._dbContext.gameRoundRepository
        .update({
          gameRoundId: gameRound.gameRoundId,
          status: GameRoundStatus.CANCELED,
        })
        .catch(() => {
          // Best-effort cleanup — don't mask the original error
        });
      throw error;
    }
  }

  protected async implementation(): Promise<PlayBetCommandOutput> {
    // Re-validate inside transaction to guard against concurrent requests
    const gameRound = await this._dbContext.gameRoundRepository.get({
      gameRoundId: this._createdRoundId,
    });

    if (!gameRound) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Round not found',
        `Round ${this._createdRoundId} was not found`,
      );
    }

    if (gameRound.status !== GameRoundStatus.INITIALIZED) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Invalid round status',
        `Round ${this._createdRoundId} is no longer in ${GameRoundStatus.INITIALIZED} status`,
      );
    }

    await this._dbContext.gameRoundRepository.update({
      gameRoundId: this._createdRoundId,
      status: GameRoundStatus.WAGERED,
    });

    const balance = this._aggregatorResponse.balance || 0;

    const { playerId, merchantId, currency, gameId } = this._sessionContext;
    await this._balanceCache.setBalance(
      playerId,
      merchantId,
      currency,
      balance,
    );

    this._metricsCollector.record({
      type: 'counter',
      name: MetricToken.BETS_TOTAL,
      labels: { game_id: gameId, merchant_id: merchantId },
    });
    this._metricsCollector.record({
      type: 'counter',
      name: MetricToken.BET_AMOUNT_TOTAL,
      labels: { game_id: gameId, merchant_id: merchantId, currency },
      value: this._input.amount,
    });

    return {
      balance,
      transaction_id: this._aggregatorResponse.transaction_id || '',
      round_id: this._createdRoundId,
    };
  }
}
