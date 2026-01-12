import { Injectable } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

import {
  ApiErrorCode,
  BusinessLogicException,
  Currency,
  SecurityService,
} from '@wtfstudios/common';

import { Query } from '../../../common/application/query.interface';
import { GameRoundStatus } from '../../../game-round/domain/enums/game-round.enum';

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
  constructor(private readonly _securityService: SecurityService) {
    super();
  }

  protected async implementation(): Promise<AuthenticateSessionQueryOutput> {
    const { hash } = this._input;

    let sessionParams: {
      currency: Currency;
      game_id: string;
      player_id: string;
      merchant_id: string;
      session_id: string;
    };

    try {
      sessionParams = JSON.parse(this._securityService.decrypt(hash));
    } catch {
      throw new BusinessLogicException(
        ApiErrorCode.GAME_SESSION_INVALID,
        'Invalid or tampered session hash',
        'The provided session hash is invalid or has been tampered with',
      );
    }

    const { currency, game_id, player_id, merchant_id, session_id } =
      sessionParams;

    const requiredFields = [
      { name: 'currency', value: currency },
      { name: 'session_id', value: session_id },
    ];

    for (const { name, value } of requiredFields) {
      if (!value) {
        throw new BusinessLogicException(
          ApiErrorCode.GAME_SESSION_INVALID,
          'Invalid session data',
          `Missing required field: ${name}`,
        );
      }
    }

    const response: AuthenticateSessionQueryOutput = {
      currency,
      session_id,
    };

    const gameRound = await this._dbContext.gameRoundRepository.getLatest({
      currency,
      gameId: game_id,
      playerId: player_id,
      merchantId: merchant_id,
      sessionId: session_id,
    });

    if (gameRound) {
      response.latest_round = {
        status: gameRound.status,
        round_id: gameRound.gameRoundId,
        bet_amount: gameRound.betAmount,
        win_amount: gameRound.winAmount,
      };
    }

    return response;
  }
}
