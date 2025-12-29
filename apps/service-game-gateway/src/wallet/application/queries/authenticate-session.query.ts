import { Injectable } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsEnum, IsNotEmpty, IsString } from 'class-validator';

import {
  ApiErrorCode,
  BusinessLogicException,
  Currency,
  SecurityService,
} from '@wtfstudios/common';

import { Query } from '../../../common/application/query.interface';

export class AuthenticateSessionQueryInput {
  @ApiProperty({
    description:
      'Encoded session hash to authenticate. This is the encrypted session token.',
    type: String,
    example: 'a1b2c3d4e5f6...',
  })
  @IsString({ message: 'Session hash must be a valid string' })
  @IsNotEmpty({ message: 'Session hash is required' })
  hash: string;
}

export class AuthenticateSessionQueryOutput {
  @ApiProperty({
    description: 'Currency code for the session',
    type: String,
    example: 'USD',
    enum: Currency,
  })
  @IsEnum(Currency, { message: 'Currency must be a valid currency code' })
  currency: Currency;

  @ApiProperty({
    description: 'Game identifier',
    type: String,
    example: 'game789',
  })
  game_id: string;

  @ApiProperty({
    description: 'Merchant identifier',
    type: String,
    example: 'merchant123',
  })
  merchant_id: string;

  @ApiProperty({
    description: 'Player identifier',
    type: String,
    example: 'player456',
  })
  player_id: string;

  @ApiProperty({
    description: 'Unique identifier for the game session',
    type: String,
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  session_id: string;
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

    let sessionParams: AuthenticateSessionQueryOutput;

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
      { name: 'game_id', value: game_id },
      { name: 'merchant_id', value: merchant_id },
      { name: 'player_id', value: player_id },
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

    return {
      currency,
      game_id,
      merchant_id,
      player_id,
      session_id,
    };
  }
}
