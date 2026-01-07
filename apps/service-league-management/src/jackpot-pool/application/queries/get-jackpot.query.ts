import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString } from 'class-validator';

import { ApiErrorCode, ResourceNotFoundException } from '@wtfstudios/common';

import { Query } from '../../../common/application/query.interface';

export class GetJackpotQueryInput {
  @ApiProperty({
    description: 'Merchant ID',
    type: String,
  })
  @IsNotEmpty({ message: 'Merchant ID is required' })
  @IsString({ message: 'Merchant ID must be a string' })
  merchantId: string;

  @ApiProperty({
    description: 'Game ID',
    type: String,
  })
  @IsNotEmpty({ message: 'Game ID is required' })
  @IsString({ message: 'Game ID must be a string' })
  gameId: string;
}

export class GetJackpotQueryOutput {
  @ApiProperty({
    description: 'Jackpot ID',
    type: String,
  })
  id: string;

  @ApiProperty({
    description: 'Merchant ID',
    type: String,
  })
  merchantId: string;

  @ApiProperty({
    description: 'Game ID',
    type: String,
  })
  gameId: string;

  @ApiProperty({
    description: 'Is the jackpot active',
    type: Boolean,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'The current balance of the jackpot',
    type: Number,
  })
  balance: number;
}

export interface IGetJackpotPoolQuery {
  execute(args: GetJackpotQueryInput): Promise<GetJackpotQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetJackpotQuery
  extends Query<GetJackpotQueryInput, GetJackpotQueryOutput>
  implements IGetJackpotPoolQuery
{
  protected async implementation(): Promise<GetJackpotQueryOutput> {
    const { merchantId, gameId } = this._input;

    const jackpot = await this._dbContext.jackpotPoolRepository.findByMerchantAndGame(
      merchantId,
      gameId,
    );

    if (!jackpot) {
      throw new ResourceNotFoundException(
        ApiErrorCode.JACKPOT_NOT_FOUND,
        `Jackpot with ID ${gameId} not found for merchant ${merchantId}`,
      );
    }

    return {
      id: jackpot.jackpotPoolId,
      merchantId: jackpot.merchantId,
      balance: jackpot.balance,
      gameId: jackpot.gameId,
      isActive: jackpot.isActive,
    };
  }
}
