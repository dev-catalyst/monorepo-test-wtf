import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsString } from 'class-validator';

import { Query } from '../../../common/application/query.interface';
import { DIToken } from '../../../common/di-tokens';
import type { IBettingGateway } from '../boundaries/betting-gateway.interface';

/** Input DTO */
export class GetLegacyUserQueryInput {
  @ApiProperty({ description: 'Merchant identifier' })
  @IsString()
  merchantId!: string;

  @ApiProperty({ description: 'Player identifier' })
  @IsString()
  playerId!: string;
}

/** Output DTO */
export class GetLegacyUserQueryOutput {
  @ApiProperty({ description: 'Merchant identifier' })
  merchantId!: string;

  @ApiProperty({ description: 'Player identifier' })
  playerId!: string;

  @ApiProperty({ description: 'Wallet address of the authenticated user' })
  walletAddress!: string;
}

@Injectable()
export class GetLegacyUserQuery extends Query<
  GetLegacyUserQueryInput,
  GetLegacyUserQueryOutput
> {
  private readonly _logger = new Logger(GetLegacyUserQuery.name);

  constructor(
    @Inject(DIToken.BETTING_GATEWAY)
    private readonly bettingGateway: IBettingGateway,
  ) {
    super();
  }

  protected async implementation(): Promise<GetLegacyUserQueryOutput> {
    const { merchantId, playerId } = this._input;

    try {
      const user = await this.bettingGateway.authenticate({
        merchantId,
        playerId,
      });

      if (!user) {
        throw new BadRequestException(
          `User not found for merchant=${merchantId} player=${playerId}`,
        );
      }

      this._logger.debug(`Fetched user ${playerId} for merchant ${merchantId}`);

      return {
        merchantId,
        playerId,
        walletAddress: user.walletAddress,
      };
    } catch (err) {
      this._logger.error(
        `Error fetching user ${playerId} for merchant ${merchantId}`,
        err,
      );
      throw err;
    }
  }
}
