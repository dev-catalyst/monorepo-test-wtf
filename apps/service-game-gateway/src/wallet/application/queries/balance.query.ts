import { Inject, Injectable, Logger, Scope } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import {
  ApiErrorCode,
  BusinessLogicException,
  type IHttpService,
} from '@wtfstudios/common';

import { Query } from '../../../common/application/query.interface';
import { DIToken, ServiceToken } from '../../../common/di-tokens';
import { type ISessionContext } from '../../../common/infrastructure/services/session-context.service';
import {
  BalanceRequest,
  BalanceResponse,
} from '../../domain/types/round-event.interface';
import { type IBalanceStateService } from '../services/balance-state-service.interface';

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
  private readonly _logger = new Logger(GetBalanceQuery.name);

  constructor(
    @Inject(DIToken.HTTP_SERVICE)
    private readonly _httpService: IHttpService,
    private readonly _configService: ConfigService,
    @Inject(ServiceToken.SESSION_CONTEXT_SERVICE)
    private readonly _sessionContext: ISessionContext,
    @Inject(ServiceToken.BALANCE_STATE_SERVICE)
    private readonly _balanceCache: IBalanceStateService,
  ) {
    super();
  }

  protected async implementation(): Promise<GetBalanceQueryOutput> {
    const { currency, merchantId, playerId, sessionId } = this._sessionContext;

    // Try cache first (display-only, graceful degradation)
    const cachedBalance = await this._balanceCache.getBalance(
      playerId,
      merchantId,
      currency,
    );

    if (cachedBalance !== null) {
      this._logger.debug(
        `Returning cached balance for player ${playerId}: ${cachedBalance}`,
      );
      return { balance: cachedBalance };
    }

    // Cache miss — fall through to aggregator
    const gameAggregatorUrl = this._configService.getOrThrow<string>(
      'GAME_AGGREGATOR_URL',
    );

    const request: BalanceRequest = {
      action: 'BALANCE',
      session_id: sessionId,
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

      const balance = response.balance || 0;

      // Populate cache with fresh balance from aggregator
      await this._balanceCache.setBalance(
        playerId,
        merchantId,
        currency,
        balance,
      );

      return { balance };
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
