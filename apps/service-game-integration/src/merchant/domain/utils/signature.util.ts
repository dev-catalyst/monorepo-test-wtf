import * as crypto from 'crypto';

export function generateSignature(
  params: Record<string, string>,
  merchantSecret: string,
): string {
  const sortedParams = Object.keys(params)
    .sort()
    .reduce(
      (acc, key) => {
        acc[key] = params[key];
        return acc;
      },
      {} as Record<string, string>,
    );

  const queryString = new URLSearchParams(sortedParams).toString();

  return crypto
    .createHmac('sha1', merchantSecret)
    .update(queryString)
    .digest('hex');
}

export function verifySignature(
  params: Record<string, string>,
  merchantSecret: string,
  clientSignature: string,
): boolean {
  const serverSign = generateSignature(params, merchantSecret);
  return serverSign === clientSignature;
}
