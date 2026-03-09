import { Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { MerchantGame } from '../../domain/entities/merchant-game.entity';

export class GetMerchantGameConfigQueryInput {
  merchantId!: string;
  gameId!: string;
}

export type GetMerchantGameConfigQueryOutput = MerchantGame | null;

export interface IGetMerchantGameConfigQuery {
  execute(
    args: GetMerchantGameConfigQueryInput,
  ): Promise<GetMerchantGameConfigQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetMerchantGameConfigQuery
  extends Query<
    GetMerchantGameConfigQueryInput,
    GetMerchantGameConfigQueryOutput
  >
  implements IGetMerchantGameConfigQuery
{
  protected async implementation(): Promise<GetMerchantGameConfigQueryOutput> {
    const { merchantId, gameId } = this._input;

    const config = await this._dbContext.merchantGameRepository.get(
      merchantId,
      gameId,
    );

    return config;
  }
}
