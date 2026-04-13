import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  Scope,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import {
  AggregatorAPIService,
  AggregatorWinResponse,
  ApiErrorCode,
  ValidationException,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import { decryptBase64 } from '../../../common/domain/utils/crypto-utils';
import { WtcResultService } from '../../../game-difficulty/application/services/wtc-result.service';
import { GameID } from '../../../game-difficulty/domain/enums/game-id.enum';
import type { WTCGameResult } from '../../../game-difficulty/domain/types/game-result.interface';
import type { GameRoundInfo } from '../../application/boundaries/game-round-repository.interface';
import { GameRoundStatus } from '../../domain/enums/game-round.enum';

export class SettleGameCommandInput {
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

  @ApiProperty({
    description: 'Encrypted game result payload',
    type: String,
  })
  @IsString({ message: 'Payload must be a valid string' })
  @IsNotEmpty({ message: 'Payload is required' })
  payload!: string;
}

export class GamePrize {
  @ApiProperty({
    description: 'Whether jackpot was won',
    type: Boolean,
  })
  jackpotWon!: boolean;

  @ApiProperty({
    description: 'Jackpot amount won',
    type: Number,
  })
  jackpotAmount!: number;

  @ApiProperty({
    description: 'Regular prize amount',
    type: Number,
  })
  regularPrize!: number;
}

export class SettleGameCommandOutput {
  @ApiProperty({
    description: 'Transaction ID',
    type: String,
  })
  transactionId!: string;

  @ApiProperty({
    description: 'Round ID',
    type: String,
  })
  roundId!: string;

  @ApiProperty({
    description: 'Game prize information',
    type: GamePrize,
  })
  gamePrize!: GamePrize | null;
}

export interface ISettleGameCommand {
  execute(input: SettleGameCommandInput): Promise<SettleGameCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class SettleGameCommand
  extends Command<SettleGameCommandInput, SettleGameCommandOutput>
  implements ISettleGameCommand
{
  private readonly _logger = new Logger(SettleGameCommand.name);

  constructor(
    @Inject(DIToken.AGGREGATOR_SERVICE)
    private readonly _aggregatorService: AggregatorAPIService,
    private readonly _wtcResultService: WtcResultService,
    private readonly _configService: ConfigService,
  ) {
    super();
  }

  protected async implementation(): Promise<SettleGameCommandOutput> {
    const { roundId, merchantId, sessionId, gameId, payload } = this._input;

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

    // Fetch current round
    const currentRound =
      await this._dbContext.gameRoundRepository.findById(roundId);

    if (!currentRound) {
      throw new BadRequestException('Round not found');
    }

    // Validate round status
    if (currentRound.status !== GameRoundStatus.STARTED) {
      throw new BadRequestException(
        `Invalid round state (status=${currentRound.status})`,
      );
    }

    // Fetch prize pool and jackpot pool
    const prizePool =
      await this._dbContext.prizePoolRepository.findByMerchantAndGame(
        merchantId,
        gameId,
      );

    if (!prizePool) {
      throw new BadRequestException('Prize pool not found');
    }

    const jackpotPool =
      await this._dbContext.jackpotPoolRepository.findByMerchantAndGame(
        merchantId,
        gameId,
      );

    if (!jackpotPool) {
      throw new BadRequestException('Jackpot pool not found');
    }

    // Calculate game results
    let gamePrize: GamePrize | null = null;
    let winLoss = 0;
    let jackpotPayout = 0;
    let payout = 0;

    try {
      // Decrypt and parse game result
      const encryptionKey =
        this._configService.get<string>('GAME_RESULT_ENCRYPTION_KEY') || '';
      const decryptedPayload = decryptBase64(encryptionKey, payload);

      this._logger.debug('Decrypted Payload', {
        payload,
        decryptedPayload,
      });

      const settlement = await this.calculateGameSettlement(
        gameId,
        currentRound,
        decryptedPayload,
        prizePool.balance,
        jackpotPool.balance,
        merchantId,
      );

      winLoss = settlement.winLoss;
      jackpotPayout = settlement.jackpotPayout;

      // Update game round with results
      await this._dbContext.gameRoundRepository.updateGameResult(
        roundId,
        GameRoundStatus.STARTED,
        GameRoundStatus.COMPLETED,
        {
          winLoss,
          jpWon: jackpotPayout,
          resultMeta: settlement.resultMeta,
        },
      );

      payout = Math.max(winLoss, 0);

      gamePrize = {
        jackpotWon: jackpotPayout > 0,
        jackpotAmount: jackpotPayout,
        regularPrize: payout,
      };
    } catch (e) {
      this._logger.error('Failed to process game result', e);
      throw new BadRequestException('Failed to process game result');
    }

    try {
      const response: AggregatorWinResponse =
        await this._aggregatorService.call({
          action: 'WIN',
          amount: payout,
          session_id: sessionId,
          round_id: currentRound.id,
        });

      if (response?.status !== 'success') {
        this._logger.error('Aggregator settlement failed', {
          response,
          roundId,
          sessionId,
        });
        throw new BadRequestException('Settle Game transaction failed');
      }

      return {
        transactionId: response.transaction_id,
        roundId,
        gamePrize,
      };
    } catch (err) {
      this._logger.error(
        'Aggregator service call failed',
        JSON.stringify({
          error: err,
          roundId,
          sessionId,
        }),
      );
      throw new BadRequestException('Game settlement service unavailable');
    }
  }

  private async calculateGameSettlement(
    gameId: string,
    currentRound: GameRoundInfo,
    decryptedPayload: string,
    prizePoolBalance: number,
    jackpotPoolBalance: number,
    merchantId: string,
  ): Promise<{
    winLoss: number;
    jackpotPayout: number;
    resultMeta: object;
  }> {
    switch (gameId) {
      case GameID.WTC: {
        const parsedGameResult: WTCGameResult = JSON.parse(decryptedPayload);

        const lastGameResult =
          await this._dbContext.gameRoundRepository.getLastGameResult<WTCGameResult>(
            merchantId,
            gameId,
            currentRound.userId,
          );

        const winLossResult = this._wtcResultService.calculateWinLossResult(
          currentRound.betAmount,
          prizePoolBalance,
          parsedGameResult,
          lastGameResult,
        );

        return {
          winLoss: winLossResult.payout,
          jackpotPayout: this._wtcResultService.calculateJackpot(
            winLossResult.position,
            jackpotPoolBalance,
          ),
          resultMeta: winLossResult.result,
        };
      }
      case GameID.STG: {
        // STG uses predetermined outcome from math model (set at bet time)
        const predeterminedOutcome =
          currentRound.resultMeta?.predeterminedOutcome;

        if (!predeterminedOutcome) {
          throw new BadRequestException(
            'Predetermined outcome not found for this STG round',
          );
        }

        const { multiplier, outcome } = predeterminedOutcome;
        const stgMultiplier =
          typeof multiplier === 'number' ? multiplier : Number(multiplier);
        if (!Number.isFinite(stgMultiplier)) {
          throw new BadRequestException(
            'Invalid predetermined outcome multiplier for this STG round',
          );
        }
        if (typeof outcome !== 'string' || outcome.trim() === '') {
          throw new BadRequestException(
            'Invalid predetermined outcome value for this STG round',
          );
        }

        return {
          winLoss:
            stgMultiplier > 0
              ? currentRound.betAmount * stgMultiplier
              : -currentRound.betAmount,
          jackpotPayout: 0,
          resultMeta: {
            ...currentRound.resultMeta,
            outcome,
            multiplier: stgMultiplier,
          },
        };
      }
      default:
        throw new BadRequestException('Unsupported Game Type');
    }
  }
}
