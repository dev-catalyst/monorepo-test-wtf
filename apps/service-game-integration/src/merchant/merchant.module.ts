import { Module } from '@nestjs/common';

import { QueryToken } from '../common/di-tokens';
import { GetMerchantQuery } from './application/queries/get-merchant.query';

@Module({
  imports: [],
  providers: [
    {
      provide: QueryToken.GET_MERCHANT,
      useClass: GetMerchantQuery,
    },
  ],
  exports: [QueryToken.GET_MERCHANT],
})
export class MerchantModule {}
