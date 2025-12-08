import { Merchant } from '../../domain/entities/merchant.entity';

export interface IMerchantRepository {
  get(args: Partial<Merchant>): Promise<Merchant | null>;
}
