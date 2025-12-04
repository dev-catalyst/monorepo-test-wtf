import { Inject, Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import type { IHttpService } from '@wtfstudios/common';
import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { DIToken } from '../../../common/di-tokens';
import type {
  BalanceRequest,
  BalanceResponse,
} from '../../domain/types/balance-request.interface';

export class GetBalanceCommandInput {
  @ApiProperty({
    description: 'Game Session ID',
    type: String,
  })
  @IsString({ message: 'Game Session ID must be a valid string' })
  @IsNotEmpty({ message: 'Game Session ID is required' })
  gameSessionId: string;
}

export class GetBalanceCommandOutput {
  @ApiProperty({
    description: 'Player balance',
    type: Number,
  })
  balance: number;

  @ApiProperty({
    description: 'Currency code',
    type: String,
  })
  currency: string;
}

export interface IGetBalanceCommand {
  execute(input: GetBalanceCommandInput): Promise<GetBalanceCommandOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetBalanceCommand
  extends Command<GetBalanceCommandInput, GetBalanceCommandOutput>
  implements IGetBalanceCommand
{
  constructor(
    @Inject(DIToken.HTTP_SERVICE)
    private readonly _httpService: IHttpService,
  ) {
    super();
  }

  protected async implementation(): Promise<GetBalanceCommandOutput> {
    const { gameSessionId } = this._input;

    // Request balance from Game Integration Service
    const gameIntegrationUrl =
      process.env.GAME_INTEGRATION_URL ||
      'http://localhost:1180/transactions/wtf';

    const requestPayload: BalanceRequest = {
      action: 'BALANCE',
      session_id: gameSessionId,
    };

    try {
      const response = (
        (await this._httpService.post<BalanceResponse>(
          gameIntegrationUrl,
          requestPayload,
        )) as any
      ).data;

      // Validate response structure
      if (!response || typeof response !== 'object') {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          'Invalid response format from game integration service',
          'Response is not a valid object',
        );
      }

      // Check for error in response
      if (response.status === 'error' || response.error_code) {
        throw new BusinessLogicException(
          ApiErrorCode.INTERNAL_SERVICE_ERROR,
          `Game integration service error: ${response.error_description || 'Unknown error'}`,
          `Error code: ${response.error_code || 'UNKNOWN'}`,
        );
      }

      // Extract balance from response
      const balance = response.balance ?? 0;
      const currency = 'USD'; // Default currency as not provided in response

      return {
        balance,
        currency,
      };
    } catch (error) {
      if (error instanceof BusinessLogicException) {
        throw error;
      }

      throw new BusinessLogicException(
        ApiErrorCode.INTERNAL_SERVICE_ERROR,
        'Failed to get balance from game integration service',
        `HTTP request failed: ${(error as Error).message}`,
      );
    }
  }
}
