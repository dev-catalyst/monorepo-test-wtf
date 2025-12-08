import { Merchant } from '../../../domain/entities/merchant.entity';

export class GetMerchantByIdQueryInput {
  merchantId: string;
}

export class GetMerchantByIdQueryOutput extends Merchant {}
