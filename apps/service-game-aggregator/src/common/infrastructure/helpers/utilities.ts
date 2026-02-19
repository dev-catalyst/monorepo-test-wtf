import crypto from 'node:crypto';

import { Merchant } from '../../../merchant/domain/entities/merchant.entity';

export class Utilities {
  static getMerchantSignature(
    merchant: Merchant,
    timestamp: string,
    payload: {
      [key: string]: unknown;
    },
  ): string {
    const nonce = crypto.randomBytes(16).toString('hex');
    const headers: {
      [key: string]: unknown;
    } = {
      ...payload,
      'x-merchant-id': merchant.merchantId,
      'x-timestamp': timestamp,
      'x-nonce':
        typeof payload['x-nonce'] === 'string' ? payload['x-nonce'] : nonce,
    };

    const sortedHeaders = Object.keys(headers)
      .sort((a, b) => a.localeCompare(b))
      .reduce(
        (acc, key) => {
          acc[key] = headers[key]?.toString() || '';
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
