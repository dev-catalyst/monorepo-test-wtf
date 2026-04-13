import { BadRequestException, Inject, Injectable, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
import { randomUUID } from 'node:crypto';

import {
  AggregatorAPIService,
  ApiErrorCode,
  ValidationException,
} from '@wtfstudios/common';
import {
  computeCombinedHash,
  createSeedPair,
  generateRandomNumber,
  generateRandomNumbers,
} from '@wtfstudios/rng';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import { StgDifficultyService } from '../../../game-difficulty/application/services/stg-difficulty.service';
import { WtcDifficultyService } from '../../../game-difficulty/application/services/wtc-difficulty.service';
import { GameID } from '../../../game-difficulty/domain/enums/game-id.enum';
import type { WTCGameResult } from '../../../game-difficulty/domain/types/game-result.interface';
import { GameRound } from '../../domain/entities/game-round.entity';

export class BetPayload {
  @ApiProperty({
    description: 'Bet amount',
    type: Number,
    minimum: 0,
  })
  @IsNumber({}, { message: 'Bet amount must be a valid number' })
  @Min(0, { message: 'Bet amount must be greater than or equal to 0' })
  betAmount!: number;

  @ApiProperty({
    description: 'Bet Type',
    type: String,
  })
  @IsString({ message: 'Bet Type must be a valid non-empty string' })
  @IsNotEmpty({ message: 'Bet Type is required' })
  betType!: string;
}

export class PlaceBetCommandInput {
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
    description: 'Session ID',
    type: String,
  })
  @IsString({ message: 'Session ID must be a valid string' })
  @IsNotEmpty({ message: 'Session ID is required' })
  sessionId!: string;

  @ApiProperty({
    description: 'Player ID',
    type: String,
  })
  @IsString({ message: 'Player ID must be a valid string' })
  @IsNotEmpty({ message: 'Player ID is required' })
  playerId!: string;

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
  payload!: BetPayload;
}

export class PlaceBetCommandOutput {
  @ApiProperty({
    description: 'Round ID',
    type: String,
  })
  roundId!: string;

  @ApiProperty({
    description: 'Bet amount',
    type: Number,
  })
  amount!: number;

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
    @Inject(DIToken.AGGREGATOR_SERVICE)
    private readonly _aggregatorService: AggregatorAPIService,
    private readonly _wtcDifficultyService: WtcDifficultyService,
    private readonly _stgDifficultyService: StgDifficultyService,
    private readonly _configService: ConfigService,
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
    let gameDifficulty;
    let rngResponse;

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

    let resultMeta: object | undefined;

    if (gameRound) {
      gameDifficulty = gameRound.gameDifficulty;
    } else {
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

      // Generate provably fair random numbers and calculate difficulty
      const seedPair = createSeedPair();
      const nonce = 1;

      const difficultyResult = await this.getGameDifficultyByGameId(
        gameId,
        merchantId,
        playerId,
        betAmount,
        prizePool.balance,
        seedPair,
        nonce,
      );

      if (difficultyResult === null) {
        throw new BadRequestException('Unsupported Game Type');
      }

      gameDifficulty = difficultyResult.gameDifficulty;
      resultMeta = difficultyResult.resultMeta;

      const resultHash = computeCombinedHash(
        seedPair.serverSeed,
        seedPair.clientSeed,
        nonce,
      );

      rngResponse = {
        seedData: {
          seedId: randomUUID(),
          serverSeed: seedPair.serverSeed,
          serverSeedHash: seedPair.serverSeedHash,
          clientSeed: seedPair.clientSeed,
          nonce,
          resultHash,
        },
      };

      const gameRoundId = `gr_${Date.now()}_${randomUUID().slice(0, 8)}`;

      const response = await this._aggregatorService.call({
        action: 'BET',
        amount: betAmount,
        session_id: sessionId,
        round_id: gameRoundId,
      });

      if (response?.status !== 'success') {
        throw new BadRequestException('Aggregator Error');
      }

      gameRound = await this._dbContext.gameRoundRepository.create(
        new GameRound({
          merchantId,
          gameId,
          sessionId,
          playerId,
          betAmount,
          prizePoolSeed: ppSeed,
          jackpotPoolSeed: jpSeed,
          gameDifficulty,
          resultMeta,
          // RNG Seed Data
          seedId: rngResponse.seedData.seedId,
          serverSeed: rngResponse.seedData.serverSeed,
          serverSeedHash: rngResponse.seedData.serverSeedHash,
          clientSeed: rngResponse.seedData.clientSeed,
          nonce: rngResponse.seedData.nonce,
          resultHash: rngResponse.seedData.resultHash,
          gameRoundId,
        }),
      );
    }

    return {
      roundId: gameRound.gameRoundId,
      amount: betAmount,
      gameDifficulty,
    };
  }

  private async getGameDifficultyByGameId(
    gameId: string,
    merchantId: string,
    playerId: string,
    betAmount: number,
    prizePoolBalance: number,
    seedPair: {
      serverSeed: string;
      clientSeed: string;
      serverSeedHash: string;
    },
    nonce: number,
  ): Promise<{ gameDifficulty: any; resultMeta?: object } | null> {
    switch (gameId) {
      case GameID.WTC: {
        const randomNumbers = generateRandomNumbers(
          seedPair.serverSeed,
          seedPair.clientSeed,
          nonce,
          3,
        );

        const lastGameResult =
          await this._dbContext.gameRoundRepository.getLastGameResult<WTCGameResult>(
            merchantId,
            gameId,
            playerId,
          );

        const gameDifficulty = this._wtcDifficultyService.calculateDifficulty(
          {
            previousGamesCount: lastGameResult?.gamesCount ?? 0,
            firstPlaces: lastGameResult?.firstPlaces ?? 0,
            secondPlaces: lastGameResult?.secondPlaces ?? 0,
            thirdPlaces: lastGameResult?.thirdPlaces ?? 0,
            regularWalletBalance: prizePoolBalance,
            betAmount,
          },
          this._configService.get('USE_LEGACY_RNG') === 'true',
          randomNumbers,
        );
        return { gameDifficulty };
      }
      case GameID.STG: {
        // STG uses the new math model: 1 random number → predetermined outcome
        const randomNumber = generateRandomNumber(
          seedPair.serverSeed,
          seedPair.clientSeed,
          nonce,
        );

        const outcomeResult =
          this._stgDifficultyService.calculateDifficulty(randomNumber);

        return {
          gameDifficulty: outcomeResult.difficulty,
          resultMeta: {
            predeterminedOutcome: {
              outcome: outcomeResult.outcome,
              multiplier: outcomeResult.multiplier,
            },
          },
        };
      }
      default:
        return null;
    }
  }
}
