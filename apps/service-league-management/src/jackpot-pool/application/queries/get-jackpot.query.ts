import { Injectable, Scope } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import { ApiErrorCode, ResourceNotFoundException } from '@wtfstudios/common';

import { Query } from '../../../common/application/query.interface';

export class GetJackpotQueryInput {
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

    const jackpot = await this._dbContext.jackpotPoolRepository.get({
      merchantId,
      gameId,
    });

    if (!jackpot) {
      throw new ResourceNotFoundException(
        ApiErrorCode.JACKPOT_NOT_FOUND,
        `Jackpot with ID ${gameId} not found for merchant ${merchantId}`,
      );
    }

    return {
      id: jackpot.jackpotPoolId,
      merchantId: jackpot.merchantId,
      gameId: jackpot.gameId,
      isActive: jackpot.isActive,
    };
  }
}
