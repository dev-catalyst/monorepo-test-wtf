import { Inject, Injectable, Scope } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';
import { randomUUID } from 'node:crypto';

import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';
import {
  computeCombinedHash,
  createSeedPair,
  generateRandomNumbers,
} from '@wtfstudios/rng';

import { Command } from '../../../common/application/command.interface';
import { ServiceToken } from '../../../common/di-tokens';
import type { ISessionContext } from '../../../common/infrastructure/services/session-context.service';
import type { IMathModelService } from '../../../game-round/application/boundaries/math-model.interface';
import type { GameRound } from '../../../game-round/domain/entities/game-round.entity';
import {
  GameEventType,
  GameRoundStatus,
} from '../../../game-round/domain/enums/game-round.enum';
import { GameSeed } from '../../../seed/domain/entities/game-seed.entity';

export class BetEventCommandInput {
  @ApiProperty({
    description: 'Round ID',
    type: String,
    example: 'round-xyz789',
  })
  @IsString({ message: 'Round ID must be a valid string' })
  @IsNotEmpty({ message: 'Round ID is required' })
  round_id!: string;

  @ApiProperty({
    description: 'Event type',
    type: String,
    enum: GameEventType,
    example: GameEventType.FLUSH_EVENT,
  })
  @IsString({ message: 'Event type must be a valid string' })
  @IsNotEmpty({ message: 'Event type is required' })
  event_type!: string;

  @ApiPropertyOptional({
    description: 'Additional event data',
    type: Object,
  })
  @IsOptional()
  @IsObject({ message: 'Data must be a valid object' })
  data?: Record<string, unknown>;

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

export class GameResultOutput {
  @ApiProperty({
    description: 'Outcome name from the math model',
    type: String,
    example: 'Win 7',
  })
  outcome!: string;

  @ApiProperty({
    description: 'Result slot index',
    type: Number,
    example: 7,
  })
  result!: number;

  @ApiProperty({
    description: 'Multiplier for the result',
    type: Number,
    example: 1.5,
  })
  multiplier!: number;
}

export class BetEventCommandOutput {
  @ApiProperty({
    description: 'Event ID',
    type: String,
    example: 'evt-123456',
  })
  event_id!: string;

  @ApiProperty({
    description: 'Round ID',
    type: String,
    example: 'round-xyz789',
  })
  round_id!: string;

  @ApiProperty({
    description: 'Event type',
    type: String,
    example: 'PLINKO_DROP',
  })
  event_type!: string;

  @ApiProperty({
    description: 'Event timestamp',
    type: String,
    example: '2024-01-15T12:00:00.000Z',
  })
  timestamp!: string;

  @ApiProperty({
    description: 'Whether the round is closed and ready for settlement',
    type: Boolean,
    example: true,
  })
  is_round_closed!: boolean;

  @ApiPropertyOptional({
    description: 'Round results from the math model',
    type: GameResultOutput,
  })
  round_results?: GameResultOutput;
}

export interface IBetEventCommand {
  execute(input: BetEventCommandInput): Promise<BetEventCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class BetEventCommand
  extends Command<BetEventCommandInput, BetEventCommandOutput>
  implements IBetEventCommand
{
  private static readonly ALLOWED_STATUSES: GameRoundStatus[] = [
    GameRoundStatus.WAGERED,
  ];

  private _validatedRound!: GameRound;
  private _activeSeed!: GameSeed;
  private _randomNumberCount!: number;

  constructor(
    @Inject(ServiceToken.MATH_MODEL)
    private readonly _mathModelService: IMathModelService,
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
  ) {
    super();
  }

  override async execute(
    input: BetEventCommandInput,
  ): Promise<BetEventCommandOutput> {
    this._input = input;
    const { round_id, event_type } = input;

    // Phase 1: Pre-transaction — DB reads and seed setup outside the Prisma
    // interactive transaction to avoid timeout under load.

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

    if (!BetEventCommand.ALLOWED_STATUSES.includes(gameRound.status)) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Invalid round status',
        `Round ${round_id} is in ${gameRound.status} status, expected one of: ${BetEventCommand.ALLOWED_STATUSES.join(', ')}`,
      );
    }

    // Get or create the player's active seed
    const { playerId, merchantId } = this._sessionContext;
    let activeSeed = await this._dbContext.gameSeedRepository.findActiveSeed(
      playerId,
      merchantId,
    );

    if (!activeSeed) {
      try {
        const seedPair = createSeedPair();
        activeSeed = await this._dbContext.gameSeedRepository.create(
          new GameSeed({
            playerId,
            merchantId,
            serverSeed: seedPair.serverSeed,
            serverSeedHash: seedPair.serverSeedHash,
            clientSeed: seedPair.clientSeed,
          }),
        );
      } catch {
        // Handle race condition: another request may have created the seed concurrently
        activeSeed = await this._dbContext.gameSeedRepository.findActiveSeed(
          playerId,
          merchantId,
        );
        if (!activeSeed) {
          throw new BusinessLogicException(
            ApiErrorCode.INTERNAL_SERVICE_ERROR,
            'Failed to create or retrieve active seed',
            `Could not create or find active seed for player ${playerId}`,
          );
        }
      }
    }

    this._validatedRound = gameRound;
    this._activeSeed = activeSeed;
    this._randomNumberCount =
      this._mathModelService.getRandomNumberCount(event_type);

    // Phase 2: Transaction — only fast atomic writes
    return await super.execute(input);
  }

  protected async implementation(): Promise<BetEventCommandOutput> {
    const { round_id, event_type, data } = this._input;

    // Re-validate round inside transaction (concurrency guard)
    const gameRound = await this._dbContext.gameRoundRepository.get({
      gameRoundId: round_id,
    });

    if (
      !gameRound ||
      !BetEventCommand.ALLOWED_STATUSES.includes(gameRound.status)
    ) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Invalid round status',
        `Round ${round_id} status changed during processing`,
      );
    }

    // Increment nonce atomically by the number of random numbers needed
    const updatedSeed = await this._dbContext.gameSeedRepository.incrementNonce(
      this._activeSeed.id,
      this._randomNumberCount,
    );

    // Use the starting nonce for this batch (nonce was incremented by count)
    const startNonce = updatedSeed.nonce - this._randomNumberCount + 1;
    const randomNumbers = generateRandomNumbers(
      updatedSeed.serverSeed,
      updatedSeed.clientSeed,
      startNonce,
      this._randomNumberCount,
    );

    // Compute game result via math model with provably fair numbers
    const gameResult = this._mathModelService.computeResult(
      event_type,
      randomNumbers,
      data,
    );

    const winAmount = this._validatedRound.betAmount * gameResult.multiplier;
    const resultHash = computeCombinedHash(
      updatedSeed.serverSeed,
      updatedSeed.clientSeed,
      startNonce,
    );

    await this._dbContext.gameRoundRepository.update({
      gameRoundId: round_id,
      winAmount,
      isRoundClosed: true,
      eventType: event_type,
      riskLevel: (data?.risk_level as string) || null,
      seedId: updatedSeed.id,
      seedNonce: startNonce,
      resultHash,
    });

    return {
      event_id: randomUUID(),
      round_id,
      event_type,
      timestamp: new Date().toISOString(),
      is_round_closed: true,
      round_results: {
        outcome: gameResult.outcome,
        result: gameResult.result,
        multiplier: gameResult.multiplier,
      },
    };
  }
}
