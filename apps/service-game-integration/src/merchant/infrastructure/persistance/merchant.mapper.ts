import { Prisma, Merchant as PrismaMerchant } from '@prisma/client';

import { Merchant } from '../../domain/entities/merchant.entity';

import MerchantWhereInput = Prisma.MerchantWhereInput;

export class MerchantMapper {
  static toDto(entity: PrismaMerchant): Merchant {
    const { id, name, merchant_key, merchant_url, created_at, updated_at } =
      entity;
    return new Merchant(
      id,
      name,
      merchant_key,
      merchant_url,
      created_at,
      updated_at,
    );
  }

  static toWhereEntity(dto: Partial<Merchant>): MerchantWhereInput {
    const { id, name, merchantKey, merchantUrl } = dto;

    return {
      ...(id && { id }),
      ...(name && { name }),
      ...(merchantKey && { merchant_key: merchantKey }),
      ...(merchantUrl && { merchant_url: merchantUrl }),
    };
  }
}
