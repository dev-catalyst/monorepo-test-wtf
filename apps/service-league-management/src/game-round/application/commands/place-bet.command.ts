import { BadRequestException, Inject, Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

import {
  ApiErrorCode,
  type IHttpService,
  ValidationException,
} from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import { useLegacyRng } from '../../../common/domain/enums/environment.enum';
import { StgDifficultyService } from '../../../game-difficulty/application/services/stg-difficulty.service';
import { WtcDifficultyService } from '../../../game-difficulty/application/services/wtc-difficulty.service';
import { GameID } from '../../../game-difficulty/domain/enums/game-id.enum';
import type {
  STGGameResult,
  WTCGameResult,
} from '../../../game-difficulty/domain/types/game-result.interface';
import { GameRound } from '../../domain/entities/game-round.entity';

export class BetPayload {
  @ApiProperty({
    description: 'Bet amount',
    type: Number,
    minimum: 0,
  })
  @IsNumber({}, { message: 'Bet amount must be a valid number' })
  @Min(0, { message: 'Bet amount must be greater than or equal to 0' })
  betAmount: number;
}

export class PlaceBetCommandInput {
  @ApiProperty({
    description: 'Merchant ID',
    type: String,
  })
  @IsString({ message: 'Merchant ID must be a valid string' })
  @IsNotEmpty({ message: 'Merchant ID is required' })
  merchantId: string;

  @ApiProperty({
    description: 'Game ID',
    type: String,
  })
  @IsString({ message: 'Game ID must be a valid string' })
  @IsNotEmpty({ message: 'Game ID is required' })
  gameId: string;

  @ApiProperty({
    description: 'Session ID',
    type: String,
  })
  @IsString({ message: 'Session ID must be a valid string' })
  @IsNotEmpty({ message: 'Session ID is required' })
  sessionId: string;

  @ApiProperty({
    description: 'Player ID',
    type: String,
  })
  @IsString({ message: 'Player ID must be a valid string' })
  @IsNotEmpty({ message: 'Player ID is required' })
  playerId: string;

  @ApiProperty({
    description: 'Round ID',
    type: String,
    required: false,
  })
  @IsString({ message: 'Round ID must be a valid string' })
  @IsOptional()
  roundId?: string;

  @ApiProperty({
    description: 'Bet payload',
    type: BetPayload,
  })
  @ValidateNested()
  @Type(() => BetPayload)
  payload: BetPayload;
}

export class PlaceBetCommandOutput {
  @ApiProperty({
    description: 'Round ID',
    type: String,
  })
  roundId: string;

  @ApiProperty({
    description: 'Bet amount',
    type: Number,
  })
  amount: number;

  @ApiProperty({
    description: 'Game difficulty metadata',
    type: Object,
  })
  gameDifficulty: any;
}

export interface IPlaceBetCommand {
  execute(input: PlaceBetCommandInput): Promise<PlaceBetCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class PlaceBetCommand
  extends Command<PlaceBetCommandInput, PlaceBetCommandOutput>
  implements IPlaceBetCommand
{
  constructor(
    @Inject(DIToken.HTTP_SERVICE)
    private readonly _httpService: IHttpService,
    private readonly _wtcDifficultyService: WtcDifficultyService,
    private readonly _stgDifficultyService: StgDifficultyService,
  ) {
    super();
  }

  protected async implementation(): Promise<PlaceBetCommandOutput> {
    const { merchantId, gameId, playerId, sessionId, payload } = this._input;
    const { betAmount } = payload;

    // Validate bet amount
    if (betAmount <= 0) {
      throw new ValidationException(``, [
        {
          field: 'betAmount',
          message: 'Bet amount must be greater than zero',
          code: ApiErrorCode.INVALID_REQUEST_FORMAT,
        },
      ]);
    }

    // Check for existing pending round for target user/game/merchant
    let gameRound = await this._dbContext.gameRoundRepository.getActive({
      merchantId,
      gameId,
      sessionId,
      playerId,
    });

    // Only proceed with database operations if payment was successful
    let rngMeta: any;

    // Fetch prize pool
    const prizePool =
      await this._dbContext.prizePoolRepository.findByMerchantAndGame(
        merchantId,
        gameId,
      );

    if (!prizePool) {
      throw new BadRequestException(
        'Prize pool not found for this merchant/game',
      );
    }

    if (!gameRound) {
      // Increment pools
      const jpSeed = await this._dbContext.jackpotPoolRepository.incrementPool(
        merchantId,
        gameId,
        betAmount,
      );
      const ppSeed = await this._dbContext.prizePoolRepository.incrementPool(
        merchantId,
        gameId,
        betAmount,
      );

      // Calculate game difficulty based on game type
      const gameIdNum = parseInt(gameId);
      switch (gameIdNum) {
        case GameID.WTC: {
          const lastGameResult =
            await this._dbContext.gameRoundRepository.getLastGameResult<WTCGameResult>(
              merchantId,
              gameId,
              playerId,
            );

          rngMeta = this._wtcDifficultyService.calculateDifficulty(
            {
              previousGamesCount: lastGameResult?.gamesCount ?? 0,
              firstPlaces: lastGameResult?.firstPlaces ?? 0,
              secondPlaces: lastGameResult?.secondPlaces ?? 0,
              thirdPlaces: lastGameResult?.thirdPlaces ?? 0,
              regularWalletBalance: prizePool.prizeValue,
              betAmount: betAmount,
            },
            useLegacyRng,
          );
          break;
        }
        case GameID.STG: {
          const lastGameResult =
            await this._dbContext.gameRoundRepository.getLastGameResult<STGGameResult>(
              merchantId,
              gameId,
              playerId,
            );

          rngMeta = this._stgDifficultyService.calculateDifficulty(
            {
              previousGamesCount: lastGameResult?.gamesCount ?? 0,
              firstPlaces: lastGameResult?.firstPlaces ?? 0,
              secondPlaces: lastGameResult?.secondPlaces ?? 0,
              thirdPlaces: lastGameResult?.thirdPlaces ?? 0,
              regularWalletBalance: prizePool.prizeValue,
              betAmount: betAmount,
            },
            useLegacyRng,
          );
          break;
        }
        default:
          throw new BadRequestException('Unsupported Game Type');
      }

      // Create new game round with the pre-generated roundId
      gameRound = await this._dbContext.gameRoundRepository.create(
        new GameRound({
          merchantId,
          gameId,
          sessionId,
          playerId,
          betAmount,
          prizePoolSeed: ppSeed,
          jackpotPoolSeed: jpSeed,
          rngMeta,
        }),
      );
    }

    // Request to deduct money from Game Integration Service BEFORE creating any records
    const gameIntegrationUrl =
      process.env.GAME_INTEGRATION_URL ||
      'http://localhost:1180/transactions/wtf';

    const response = await this._httpService.post(`${gameIntegrationUrl}`, {
      action: 'BET',
      amount: betAmount,
      gameSessionId: sessionId,
      roundId: gameRound.gameRoundId,
    });

    if (!response) {
      // TODO: GameRoundStatus.CANCELLED
    }

    return {
      roundId: gameRound.gameRoundId,
      amount: betAmount,
      gameDifficulty: rngMeta,
    };
  }
}
