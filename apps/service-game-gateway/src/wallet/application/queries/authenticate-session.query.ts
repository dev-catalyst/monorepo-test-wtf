import { Inject, Injectable } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

import { Currency, type RiskLevelBetLimits } from '@wtfstudios/common';
import { GameEventType, GameRoundStatus } from '@wtfstudios/game-client';

import { Query } from '../../../common/application/query.interface';
import { ServiceToken } from '../../../common/di-tokens';
import { type ISessionContext } from '../../../common/infrastructure/services/session-context.service';
import { type IMathModelService } from '../../../game-round/application/boundaries/math-model.interface';

export class AuthenticateSessionQueryInput {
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

export class LatestRoundDto {
  @ApiProperty({
    description: 'Current status of the round',
    type: String,
    example: 'WAGERED',
    enum: GameRoundStatus,
  })
  status!: GameRoundStatus;

  @ApiProperty({
    description: 'Unique identifier for the round',
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  round_id!: string;

  @ApiProperty({
    description: 'Bet amount for this round',
    type: Number,
    example: 50,
  })
  bet_amount!: number;

  @ApiProperty({
    description: 'Win amount for this round',
    type: Number,
    example: 0,
  })
  win_amount!: number;

  @ApiProperty({
    description: 'Whether the round is closed and ready for settlement',
    type: Boolean,
    example: false,
  })
  is_round_closed!: boolean;
}

export class AuthenticateSessionQueryOutput {
  @ApiProperty({
    description: 'Currency code for the session',
    type: String,
    example: 'USD',
    enum: Currency,
  })
  @IsEnum(Currency, { message: 'Currency must be a valid currency code' })
  currency!: Currency;

  @ApiProperty({
    description: 'Unique identifier for the game session',
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  session_id!: string;

  @ApiProperty({
    description: 'Latest round details',
    type: LatestRoundDto,
    required: false,
    nullable: true,
  })
  @IsOptional()
  latest_round?: LatestRoundDto;

  @ApiProperty({
    description:
      'Risk-level-keyed bet limits for this session (from merchant config)',
    type: 'object',
    additionalProperties: {
      type: 'object',
      properties: {
        min: { type: 'number' },
        max: { type: 'number' },
      },
    },
    example: {
      LOW: { min: 0.1, max: 1000 },
      MEDIUM: { min: 0.1, max: 500 },
      HIGH: { min: 0.1, max: 200 },
    },
    nullable: true,
  })
  @IsOptional()
  bet_limits?: RiskLevelBetLimits;

  @ApiProperty({
    description: 'Per-event-type multiplier arrays keyed by risk level',
    type: 'object',
    additionalProperties: {
      type: 'object',
      properties: {
        LOW: { type: 'array' },
        MEDIUM: { type: 'array' },
        HIGH: { type: 'array' },
      },
    },
    example: {
      [GameEventType.FLUSH_EVENT]: {
        LOW: [0.25, 0.5, 1, 2, 5, 10, 25, 50],
        MEDIUM: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100],
        HIGH: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250],
      },
    },
  })
  @IsOptional()
  event_types?: Record<string, Record<string, number[]>>;
}

export interface IAuthenticateSessionQuery {
  execute(
    args: AuthenticateSessionQueryInput,
  ): Promise<AuthenticateSessionQueryOutput>;
}

@Injectable()
export class AuthenticateSessionQuery
  extends Query<AuthenticateSessionQueryInput, AuthenticateSessionQueryOutput>
  implements IAuthenticateSessionQuery
{
  constructor(
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
    @Inject(ServiceToken.MATH_MODEL)
    private readonly _mathModelService: IMathModelService,
  ) {
    super();
  }

  protected async implementation(): Promise<AuthenticateSessionQueryOutput> {
    const { currency, gameId, playerId, merchantId, sessionId, betLimits } =
      this._sessionContext;

    const response: AuthenticateSessionQueryOutput = {
      currency,
      session_id: sessionId,
    };

    // Risk-level bet limits from hash (optional)
    if (betLimits && Object.keys(betLimits).length > 0) {
      response.bet_limits = betLimits;
    }

    // Event type multipliers from math models (optional)
    const { eventTypes } = this._sessionContext;
    if (eventTypes.length > 0) {
      const eventTypesResult: Record<string, Record<string, number[]>> = {};

      for (const eventType of eventTypes) {
        const multipliers = this._mathModelService.getMultipliers(eventType);
        if (multipliers) {
          eventTypesResult[eventType] = multipliers;
        }
      }

      if (Object.keys(eventTypesResult).length > 0) {
        response.event_types = eventTypesResult;
      }
    }

    const gameRound = await this._dbContext.gameRoundRepository.getLatest({
      currency,
      gameId,
      playerId,
      merchantId,
      sessionId,
    });

    if (gameRound) {
      response.latest_round = {
        status: gameRound.status,
        round_id: gameRound.gameRoundId,
        bet_amount: gameRound.betAmount,
        win_amount: gameRound.winAmount,
        is_round_closed: gameRound.isRoundClosed,
      };
    }

    return response;
  }
}
