import crypto from 'crypto';

import { Merchant } from '../../../merchant/domain/entities/merchant.entity';

export class Utilities {
  static getMerchantSignature(merchant: Merchant, payload: object): string {
    const timestamp = Math.floor(Date.now() / 1000);
    const nonce = crypto.randomBytes(16).toString('hex');
    const headers = {
      ...payload,
      'x-merchant-id': merchant.merchantId,
      'x-timestamp': timestamp.toString(),
      'x-nonce':
        typeof payload['x-nonce'] === 'string' ? payload['x-nonce'] : nonce,
    };

    const sortedHeaders = Object.keys(headers)
      .sort()
      .reduce(
        (acc, key) => {
          acc[key] = headers[key];
          return acc;
        },
        {} as Record<string, string>,
      );

    const queryString = new URLSearchParams(sortedHeaders).toString();
    return crypto
      .createHmac('sha1', merchant.secretKey)
      .update(queryString)
      .digest('hex');
  }
}
