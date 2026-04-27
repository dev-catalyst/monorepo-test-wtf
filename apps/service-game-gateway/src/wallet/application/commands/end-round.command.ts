import { Inject, Injectable, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import {
  ApiErrorCode,
  BusinessLogicException,
  type IHttpService,
} from '@wtfstudios/common';
import { GameRoundStatus } from '@wtfstudios/game-client';

import { Command } from '../../../common/application/command.interface';
import { DIToken, MetricToken, ServiceToken } from '../../../common/di-tokens';
import type { ISessionContext } from '../../../common/infrastructure/services/session-context.service';
import type { IMathModelService } from '../../../game-round/application/boundaries/math-model.interface';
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
  private _aggregatorResponse!: WinResponse;
  private _validatedRoundId!: string;
  private _validatedWinAmount = 0;
  private _hasImplicitCashout = false;
  private _roundCreatedAt: Date | null = null;

  constructor(
    @Inject(DIToken.HTTP_SERVICE)
    private readonly _httpService: IHttpService,
    private readonly _configService: ConfigService,
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
    @Inject(ServiceToken.BALANCE_STATE_SERVICE)
    private readonly _balanceCache: IBalanceStateService,
    @Inject(ServiceToken.MATH_MODEL)
    private readonly _mathModelService: IMathModelService,
  ) {
    super();
  }

  override async execute(
    input: EndRoundCommandInput,
  ): Promise<EndRoundCommandOutput> {
    // Phase 1: Pre-transaction — validate and call aggregator outside the
    // Prisma interactive transaction to avoid timeout on slow HTTP calls.
    const { round_id } = input;
    const { sessionId, gameId, merchantId } = this._sessionContext;

    const gameRound = await this._dbContext.gameRoundRepository.get({
      gameRoundId: round_id,
    });

    if (!gameRound) {
      throw new BusinessLogicException(
        ApiErrorCode.ROUND_NOT_FOUND,
        'Round not found',
        `No round found with ID: ${round_id}`,
      );
    }

    if (gameRound.status !== GameRoundStatus.WAGERED) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Invalid round status',
        `Round ${round_id} is in ${gameRound.status} status, expected ${GameRoundStatus.WAGERED}`,
      );
    }

    if (gameRound.sessionId !== sessionId) {
      throw new BusinessLogicException(
        ApiErrorCode.SESSION_MISMATCH,
        'Session mismatch',
        `Round ${round_id} does not belong to session ${sessionId}`,
      );
    }

    // Implicit cashout for multi-step rounds.
    // NOTE: This DB write is intentionally outside the main transaction.
    // If the aggregator call fails after this write, the round will have
    // isRoundClosed=true but status=WAGERED. On retry, the implicit cashout
    // block is skipped (requires !isRoundClosed), and _validatedWinAmount
    // falls back to the already-updated gameRound.winAmount, so the retry
    // settles correctly with the aggregator.
    if (
      gameRound.currentStep > 0 &&
      !gameRound.isRoundClosed &&
      gameRound.eventType &&
      this._mathModelService.isMultiStep(gameRound.eventType)
    ) {
      const riskLevel = gameRound.riskLevel || 'MEDIUM';
      const allMultipliers = this._mathModelService.getMultipliers(
        gameRound.eventType,
      );
      const multiplierTable = allMultipliers?.[riskLevel] || [];
      const totalDoors = multiplierTable.length;
      const multiplier =
        multiplierTable[totalDoors - gameRound.currentStep] ?? 0;
      const implicitWinAmount = gameRound.betAmount * multiplier;

      await this._dbContext.gameRoundRepository.update({
        gameRoundId: round_id,
        winAmount: implicitWinAmount,
        isRoundClosed: true,
      });

      // Use the implicit cashout amount for aggregator
      this._validatedWinAmount = implicitWinAmount;
      this._hasImplicitCashout = true;
      this._validatedRoundId = round_id;
    }

    const gameAggregatorUrl = this._configService.getOrThrow<string>(
      'GAME_AGGREGATOR_URL',
    );

    const request: WinRequest = {
      action: 'WIN',
      amount: this._hasImplicitCashout
        ? this._validatedWinAmount
        : gameRound.winAmount,
      session_id: sessionId,
      round_id,
      is_round_closed: this._hasImplicitCashout || gameRound.isRoundClosed,
    };

    try {
      const response = await this._settleWithAggregator(
        gameAggregatorUrl,
        request,
      );

      // Store results for the transactional phase
      this._aggregatorResponse = response;
      this._validatedRoundId = round_id;
      if (!this._hasImplicitCashout) {
        this._validatedWinAmount = gameRound.winAmount;
      }
      this._roundCreatedAt = gameRound.createdAt;

      // Phase 2: Transaction — only fast DB operations run inside the tx
      return await super.execute(input);
    } catch (error) {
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
        name: MetricToken.SETTLEMENT_FAILURES_TOTAL,
        labels: {
          game_id: gameId,
          merchant_id: merchantId,
          error_code: errorCode,
        },
      });
      this._metricsCollector.flush();
      throw error;
    }
  }

  private async _settleWithAggregator(
    gameAggregatorUrl: string,
    request: WinRequest,
  ): Promise<WinResponse> {
    let response: WinResponse;
    try {
      response = await this._httpService.post<WinResponse>(
        gameAggregatorUrl,
        request,
      );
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

    if (!response || typeof response !== 'object') {
      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        'Invalid response format from game aggregator service',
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

    return response;
  }

  protected async implementation(): Promise<EndRoundCommandOutput> {
    const { sessionId } = this._sessionContext;

    // Re-validate inside transaction to guard against concurrent requests
    const gameRound = await this._dbContext.gameRoundRepository.get({
      gameRoundId: this._validatedRoundId,
    });

    if (!gameRound || gameRound.status !== GameRoundStatus.WAGERED) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Invalid round status',
        `Round ${this._validatedRoundId} is no longer in ${GameRoundStatus.WAGERED} status`,
      );
    }

    if (gameRound.sessionId !== sessionId) {
      throw new BusinessLogicException(
        ApiErrorCode.SESSION_MISMATCH,
        'Session mismatch',
        `Round ${this._validatedRoundId} does not belong to session ${sessionId}`,
      );
    }

    await this._dbContext.gameRoundRepository.update({
      gameRoundId: this._validatedRoundId,
      status: GameRoundStatus.COMPLETED,
    });

    const balance = this._aggregatorResponse.balance || 0;

    const { currency, merchantId, playerId, gameId } = this._sessionContext;
    await this._balanceCache.setBalance(
      playerId,
      merchantId,
      currency,
      balance,
    );

    this._metricsCollector.record({
      type: 'counter',
      name: MetricToken.ROUNDS_COMPLETED_TOTAL,
      labels: {
        game_id: gameId,
        merchant_id: merchantId,
        status: GameRoundStatus.COMPLETED,
      },
    });
    this._metricsCollector.record({
      type: 'counter',
      name: MetricToken.WIN_AMOUNT_TOTAL,
      labels: { game_id: gameId, merchant_id: merchantId, currency },
      value: this._validatedWinAmount,
    });
    if (this._roundCreatedAt) {
      const durationSeconds =
        (Date.now() - this._roundCreatedAt.getTime()) / 1000;
      this._metricsCollector.record({
        type: 'histogram',
        name: MetricToken.ROUND_DURATION_SECONDS,
        labels: { game_id: gameId },
        value: durationSeconds,
      });
    }

    return {
      balance,
      transaction_id: this._aggregatorResponse.transaction_id || '',
      round_id: this._validatedRoundId,
      win_amount: this._validatedWinAmount,
    };
  }
}
