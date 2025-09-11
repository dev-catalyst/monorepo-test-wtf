import { Module } from '@nestjs/common';

import { QueryToken } from '../common/di-tokens';
import { GetMerchantByIdQuery } from './application/queries/get-merchant-by-id.query';

@Module({
  imports: [],
  providers: [
    {
      provide: QueryToken.GET_MERCHANT,
      useClass: GetMerchantByIdQuery,
    },
  ],
  exports: [QueryToken.GET_MERCHANT],
})
export class MerchantModule {}
