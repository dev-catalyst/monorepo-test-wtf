import { Inject, Injectable, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import {
  ApiErrorCode,
  BusinessLogicException,
  Currency,
  type IHttpService,
  SecurityService,
} from '@wtfstudios/common';

import { Query } from '../../../common/application/query.interface';
import { DIToken } from '../../../common/di-tokens';
import {
  BalanceRequest,
  BalanceResponse,
} from '../../domain/types/round-event.interface';

export class GetBalanceQueryInput {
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

export class GetBalanceQueryOutput {
  @ApiProperty({
    description: 'Player current balance',
    type: Number,
    example: 10000,
  })
  balance!: number;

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

export interface IGetBalanceQuery {
  execute(input: GetBalanceQueryInput): Promise<GetBalanceQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetBalanceQuery
  extends Query<GetBalanceQueryInput, GetBalanceQueryOutput>
  implements IGetBalanceQuery
{
  constructor(
    @Inject(DIToken.HTTP_SERVICE)
    private readonly _httpService: IHttpService,
    private readonly _configService: ConfigService,
    private readonly _securityService: SecurityService,
  ) {
    super();
  }

  protected async implementation(): Promise<GetBalanceQueryOutput> {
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

    const { session_id } = sessionParams;

    // Prepare request to aggregator
    const gameAggregatorUrl = this._configService.getOrThrow<string>(
      'GAME_AGGREGATOR_URL',
    );

    const request: BalanceRequest = {
      action: 'BALANCE',
      session_id,
    };

    try {
      const response = await this._httpService.post<BalanceResponse>(
        gameAggregatorUrl,
        request,
      );

      // Validate response structure
      if (!response || typeof response !== 'object') {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          'Invalid response format from game aggregator service',
          'Response is not a valid object',
        );
      }

      // Check for error in response
      if (response.status === 'error' || response.error_code) {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          `Game aggregator service error: ${response.error_description || 'Unknown error'}`,
          `Error code: ${response.error_code || 'UNKNOWN'}`,
        );
      }

      return {
        balance: response.balance || 0,
      };
    } catch (error) {
      if (error instanceof BusinessLogicException) {
        throw error;
      }

      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        'Failed to get balance from game aggregator service',
        `HTTP request failed: ${(error as Error).message}`,
      );
    }
  }
}
