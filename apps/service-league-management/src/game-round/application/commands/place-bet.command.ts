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
import { randomUUID } from 'node:crypto';

import {
  AggregatorAPIService,
  ApiErrorCode,
  ValidationException,
} from '@wtfstudios/common';
import {
  computeCombinedHash,
  createSeedPair,
  generateRandomNumbers,
} from '@wtfstudios/rng';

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

      // Generate provably fair random numbers
      if (!useLegacyRng) {
        const seedPair = createSeedPair();
        const count = 3;
        const nonce = 1;
        const randomNumbers = generateRandomNumbers(
          seedPair.serverSeed,
          seedPair.clientSeed,
          nonce,
          count,
        );
        const resultHash = computeCombinedHash(
          seedPair.serverSeed,
          seedPair.clientSeed,
          nonce,
        );
        rngResponse = {
          randomNumbers,
          seedData: {
            seedId: randomUUID(),
            serverSeed: seedPair.serverSeed,
            serverSeedHash: seedPair.serverSeedHash,
            clientSeed: seedPair.clientSeed,
            nonce,
            resultHash,
          },
        };
      }

      // Calculate game difficulty based on game id
      gameDifficulty = await this.getGameDifficultyByGameId(
        gameId,
        merchantId,
        playerId,
        betAmount,
        prizePool.balance,
        rngResponse?.randomNumbers,
      );

      if (gameDifficulty === null) {
        throw new BadRequestException('Unsupported Game Type');
      }

      const gameRoundId = `gr_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

      const response = await this._aggregatorService.call({
        action: 'BET',
        amount: betAmount,
        session_id: sessionId,
        round_id: gameRoundId,
      });

      if (!response || response.status !== 'success') {
        throw new BadRequestException(response ?? 'Aggregator Error');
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
          // RNG Seed Data
          seedId: rngResponse?.seedData.seedId,
          serverSeed: rngResponse?.seedData.serverSeed,
          serverSeedHash: rngResponse?.seedData.serverSeedHash,
          clientSeed: rngResponse?.seedData.clientSeed,
          nonce: rngResponse?.seedData.nonce,
          resultHash: rngResponse?.seedData.resultHash,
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
    randomNumbers?: number[],
  ): Promise<any> {
    let gameDifficulty: any;

    // Calculate game difficulty based on game type
    switch (gameId) {
      case GameID.WTC: {
        const lastGameResult =
          await this._dbContext.gameRoundRepository.getLastGameResult<WTCGameResult>(
            merchantId,
            gameId,
            playerId,
          );

        gameDifficulty = this._wtcDifficultyService.calculateDifficulty(
          {
            previousGamesCount: lastGameResult?.gamesCount ?? 0,
            firstPlaces: lastGameResult?.firstPlaces ?? 0,
            secondPlaces: lastGameResult?.secondPlaces ?? 0,
            thirdPlaces: lastGameResult?.thirdPlaces ?? 0,
            regularWalletBalance: prizePoolBalance,
            betAmount,
          },
          useLegacyRng,
          randomNumbers,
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

        gameDifficulty = this._stgDifficultyService.calculateDifficulty(
          {
            previousGamesCount: lastGameResult?.gamesCount ?? 0,
            firstPlaces: lastGameResult?.firstPlaces ?? 0,
            secondPlaces: lastGameResult?.secondPlaces ?? 0,
            thirdPlaces: lastGameResult?.thirdPlaces ?? 0,
            regularWalletBalance: prizePoolBalance,
            betAmount,
          },
          useLegacyRng,
          randomNumbers,
        );
        break;
      }
      default:
        return null;
    }

    return gameDifficulty;
  }
}
