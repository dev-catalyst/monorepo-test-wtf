import { Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import {
  GetMerchantByIdQueryInput,
  GetMerchantByIdQueryOutput,
} from './dto/get-merchant-by-id.dto';

export interface IGetMerchantByIdQuery {
  execute(args: GetMerchantByIdQueryInput): Promise<GetMerchantByIdQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetMerchantByIdQuery extends Query<
  GetMerchantByIdQueryInput,
  GetMerchantByIdQueryOutput
> {
  protected async implementation(): Promise<GetMerchantByIdQueryOutput> {
    const { merchantId } = this._input;
    return this._dbContext.merchantRepository.get({ merchantId: merchantId });
  }
}
