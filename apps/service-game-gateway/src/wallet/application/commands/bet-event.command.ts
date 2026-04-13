import { Inject, Injectable, Scope } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';
import { randomUUID } from 'node:crypto';

import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';
import { GameEventType, GameRoundStatus } from '@wtfstudios/game-client';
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
  private _isCashout = false;
  private _isMultiStep = false;
  private _multiplierTable: number[] = [];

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

    // Handle CASHOUT — no math model or seed needed
    if (input.event_type === GameEventType.CASHOUT) {
      if (gameRound.currentStep === 0) {
        throw new BusinessLogicException(
          ApiErrorCode.INVALID_ROUND_STATUS,
          'Cannot cashout before taking any steps',
          `Round ${round_id} has no steps taken yet`,
        );
      }
      this._validatedRound = gameRound;
      this._isCashout = true;
      // Skip seed setup, go straight to transaction
      return await super.execute(input);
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

    this._isMultiStep = this._mathModelService.isMultiStep(event_type);

    if (this._isMultiStep) {
      const inputRiskLevel = (input.data?.risk_level as string) || null;
      const resolvedRiskLevel =
        inputRiskLevel || gameRound.riskLevel || 'MEDIUM';

      // Validate risk level consistency for subsequent steps
      if (
        gameRound.currentStep > 0 &&
        inputRiskLevel &&
        gameRound.riskLevel &&
        inputRiskLevel !== gameRound.riskLevel
      ) {
        throw new BusinessLogicException(
          ApiErrorCode.INVALID_PARAMETER_VALUE,
          'Risk level cannot change mid-game',
          `Round ${round_id} started with risk level ${gameRound.riskLevel}, got ${inputRiskLevel}`,
        );
      }

      // Get multiplier table for the resolved risk level
      const allMultipliers = this._mathModelService.getMultipliers(event_type);
      const multiplierTable = allMultipliers?.[resolvedRiskLevel];

      if (!Array.isArray(multiplierTable) || multiplierTable.length === 0) {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          'Invalid multiplier table',
          `No multipliers configured for event type ${event_type} and risk level ${resolvedRiskLevel}`,
        );
      }

      this._multiplierTable = multiplierTable;
    }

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

    if (gameRound.isRoundClosed) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Round is already closed',
        `Round ${round_id} is already closed`,
      );
    }

    // Path A: CASHOUT
    if (this._isCashout) {
      return this._handleCashout(gameRound, round_id);
    }

    // Path B: Multi-step STEP
    if (this._isMultiStep) {
      return this._handleMultiStep(gameRound, round_id, event_type, data);
    }

    // Path C: Single-event (existing behavior)
    return this._handleSingleEvent(gameRound, round_id, event_type, data);
  }

  private async _handleCashout(
    gameRound: GameRound,
    roundId: string,
  ): Promise<BetEventCommandOutput> {
    const storedEventType = gameRound.eventType;
    if (!storedEventType) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Missing round event type',
        `Round ${roundId} cannot be cashed out without a stored event type`,
      );
    }

    const storedRiskLevel = gameRound.riskLevel || 'MEDIUM';

    const allMultipliers =
      this._mathModelService.getMultipliers(storedEventType);
    const multiplierTable = allMultipliers?.[storedRiskLevel];

    if (!Array.isArray(multiplierTable) || multiplierTable.length === 0) {
      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        'Invalid multiplier table',
        `No multipliers configured for event type ${storedEventType} and risk level ${storedRiskLevel}`,
      );
    }

    const totalDoors = multiplierTable.length;
    const multiplierIndex = totalDoors - gameRound.currentStep;

    if (multiplierIndex < 0 || multiplierIndex >= multiplierTable.length) {
      throw new BusinessLogicException(
        ApiErrorCode.INVALID_ROUND_STATUS,
        'Invalid cashout step',
        `Round ${roundId} current step ${gameRound.currentStep} is out of range`,
      );
    }

    const multiplier = multiplierTable[multiplierIndex];
    const winAmount = gameRound.betAmount * multiplier;

    await this._dbContext.gameRoundRepository.update({
      gameRoundId: roundId,
      winAmount,
      isRoundClosed: true,
    });

    return {
      event_id: randomUUID(),
      round_id: roundId,
      event_type: GameEventType.CASHOUT,
      timestamp: new Date().toISOString(),
      is_round_closed: true,
      round_results: {
        outcome: 'Cashout',
        result: gameRound.currentStep,
        multiplier,
      },
    };
  }

  private async _handleMultiStep(
    gameRound: GameRound,
    roundId: string,
    eventType: string,
    data?: Record<string, unknown>,
  ): Promise<BetEventCommandOutput> {
    let crashResult: { outcome: string; result: number; multiplier: number };

    if (gameRound.currentStep === 0) {
      // First step: increment nonce, generate random numbers, call play()
      const updatedSeed =
        await this._dbContext.gameSeedRepository.incrementNonce(
          this._activeSeed.id,
          this._randomNumberCount,
        );

      const startNonce = updatedSeed.nonce - this._randomNumberCount + 1;
      const randomNumbers = generateRandomNumbers(
        updatedSeed.serverSeed,
        updatedSeed.clientSeed,
        startNonce,
        this._randomNumberCount,
      );

      crashResult = this._mathModelService.computeResult(
        eventType,
        randomNumbers,
        data,
      );

      const resultHash = computeCombinedHash(
        updatedSeed.serverSeed,
        updatedSeed.clientSeed,
        startNonce,
      );

      const riskLevel =
        (data?.risk_level as string) || gameRound.riskLevel || 'MEDIUM';

      const stepResult = this._resolveStepOutcome(
        1,
        crashResult.result,
        gameRound.betAmount,
      );

      await this._dbContext.gameRoundRepository.update({
        gameRoundId: roundId,
        winAmount: stepResult.winAmount,
        isRoundClosed: stepResult.isRoundClosed,
        eventType,
        riskLevel,
        seedId: updatedSeed.id,
        seedNonce: startNonce,
        resultHash,
        currentStep: 1,
      });

      return this._buildStepResponse(roundId, eventType, stepResult);
    } else {
      // Subsequent steps: re-derive using the seed referenced by the round
      if (!gameRound.seedId) {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          'Round seed reference is missing',
          `Round ${roundId} has no seed reference for re-derivation`,
        );
      }

      const roundSeed = await this._dbContext.gameSeedRepository.findById(
        gameRound.seedId,
      );

      if (!roundSeed) {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          'Round seed not found',
          `Seed ${gameRound.seedId} referenced by round ${roundId} not found`,
        );
      }

      const randomNumbers = generateRandomNumbers(
        roundSeed.serverSeed,
        roundSeed.clientSeed,
        gameRound.seedNonce!,
        this._randomNumberCount,
      );

      const storedEventType = gameRound.eventType || eventType;
      const storedRiskLevel = gameRound.riskLevel;

      crashResult = this._mathModelService.computeResult(
        storedEventType,
        randomNumbers,
        storedRiskLevel ? { risk_level: storedRiskLevel } : data,
      );

      const newStep = gameRound.currentStep + 1;
      const stepResult = this._resolveStepOutcome(
        newStep,
        crashResult.result,
        gameRound.betAmount,
      );

      await this._dbContext.gameRoundRepository.update({
        gameRoundId: roundId,
        winAmount: stepResult.winAmount,
        isRoundClosed: stepResult.isRoundClosed,
        currentStep: newStep,
      });

      return this._buildStepResponse(roundId, storedEventType, stepResult);
    }
  }

  private _resolveStepOutcome(
    newStep: number,
    crashResultIndex: number,
    betAmount: number,
  ): {
    winAmount: number;
    isRoundClosed: boolean;
    stepMultiplier: number;
    outcome: string;
    step: number;
  } {
    const totalDoors = this._multiplierTable.length;
    const crashDoorNumber = totalDoors - crashResultIndex;

    if (newStep > crashDoorNumber) {
      return {
        winAmount: 0,
        isRoundClosed: true,
        stepMultiplier: 0,
        outcome: 'Crash',
        step: newStep,
      };
    }

    if (newStep >= totalDoors) {
      const stepMultiplier = this._multiplierTable[0];
      return {
        winAmount: betAmount * stepMultiplier,
        isRoundClosed: true,
        stepMultiplier,
        outcome: `Door ${newStep}`,
        step: newStep,
      };
    }

    const stepMultiplier = this._multiplierTable[totalDoors - newStep];
    return {
      winAmount: betAmount * stepMultiplier,
      isRoundClosed: false,
      stepMultiplier,
      outcome: `Door ${newStep}`,
      step: newStep,
    };
  }

  private _buildStepResponse(
    roundId: string,
    eventType: string,
    stepResult: {
      isRoundClosed: boolean;
      outcome: string;
      step: number;
      stepMultiplier: number;
    },
  ): BetEventCommandOutput {
    return {
      event_id: randomUUID(),
      round_id: roundId,
      event_type: eventType,
      timestamp: new Date().toISOString(),
      is_round_closed: stepResult.isRoundClosed,
      round_results: {
        outcome: stepResult.outcome,
        result: stepResult.step,
        multiplier: stepResult.stepMultiplier,
      },
    };
  }

  private async _handleSingleEvent(
    _gameRound: GameRound,
    roundId: string,
    eventType: string,
    data?: Record<string, unknown>,
  ): Promise<BetEventCommandOutput> {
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
      eventType,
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
      gameRoundId: roundId,
      winAmount,
      isRoundClosed: true,
      eventType,
      riskLevel: (data?.risk_level as string) || null,
      seedId: updatedSeed.id,
      seedNonce: startNonce,
      resultHash,
    });

    return {
      event_id: randomUUID(),
      round_id: roundId,
      event_type: eventType,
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
