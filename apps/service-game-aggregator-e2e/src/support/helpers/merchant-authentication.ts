import crypto from 'crypto';

import { Merchant } from '@wtfstudios/db-client-integration';

export function getMerchantHeaders(
  merchant: Merchant,
  payload: object,
): Record<string, any> {
  const timestamp = Math.floor(Date.now() / 1000);
  const nonce = crypto.randomBytes(16).toString('hex');
  const headers = {
    ...payload,
    'x-merchant-id': merchant.id,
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
  const signature = crypto
    .createHmac('sha1', merchant.secret_key)
    .update(queryString)
    .digest('hex');

  return {
    ...headers,
    'x-sign': signature,
  };
}
