import {
  Merchant as MerchantEntity,
  Prisma,
} from '@wtfstudios/db-client-integration';

import { Merchant } from '../../domain/entities/merchant.entity';

import MerchantWhereInput = Prisma.MerchantWhereInput;

export class MerchantMapper {
  static toDto(entity: MerchantEntity): Merchant {
    const { id, name, secret_key, webhook_url } = entity;
    return new Merchant({
      merchantId: id,
      name,
      secretKey: secret_key,
      webhookUrl: webhook_url,
    });
  }

  static toWhereEntity(dto: Partial<Merchant>): MerchantWhereInput {
    const { merchantId, name, secretKey, webhookUrl } = dto;

    return {
      ...(merchantId && { id: merchantId }),
      ...(name && { name }),
      ...(secretKey && { secret_key: secretKey }),
      ...(webhookUrl && { webhook_url: webhookUrl }),
    };
  }
}
