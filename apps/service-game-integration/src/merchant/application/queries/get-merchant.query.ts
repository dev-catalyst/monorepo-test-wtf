import { Injectable, Scope } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';
import { ApiErrorCode } from '../../../common/domain/enums/api-error-codes.enum';
import { ResourceNotFoundException } from '../../../common/infrastructure/exceptions/api.exceptions';
import {
  GetMerchantByIdQueryInput,
  GetMerchantByIdQueryOutput,
} from './dto/get-merchant-by-id.dto';

export interface IGetMerchantByIdQuery {
  execute(args: GetMerchantByIdQueryInput): Promise<GetMerchantByIdQueryOutput>;
}

@Injectable({ scope: Scope.REQUEST })
export class GetMerchantQuery extends Query<
  GetMerchantByIdQueryInput,
  GetMerchantByIdQueryOutput
> {
  protected async implementation(): Promise<GetMerchantByIdQueryOutput> {
    const { merchantId } = this._input;
    const merchant = await this._dbContext.merchantRepository.get({
      merchantId,
    });

    if (!merchant) {
      throw new ResourceNotFoundException(
        ApiErrorCode.MERCHANT_NOT_FOUND,
        `Merchant with ID ${merchantId} not found`,
        `No merchant record found for ID ${merchantId}`,
      );
    }

    return merchant;
  }
}
