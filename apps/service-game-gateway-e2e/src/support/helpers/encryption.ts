import * as crypto from 'crypto';

import { type RiskLevelBetLimits } from '@wtfstudios/common';

const ENCRYPTION_ALGORITHM = 'aes-256-cbc';
const ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY ||
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const ENCRYPTION_IV =
  process.env.ENCRYPTION_IV || '0123456789abcdef0123456789abcdef';

function getEncryptionKey(): Buffer {
  const key = Buffer.from(ENCRYPTION_KEY, 'hex');
  if (key.length !== 32) {
    throw new Error(
      `Invalid ENCRYPTION_KEY length: expected 32 bytes, got ${key.length} bytes`,
    );
  }
  return key;
}

function getInitVector(): Buffer {
  const iv = Buffer.from(ENCRYPTION_IV, 'hex');
  if (iv.length !== 16) {
    throw new Error(
      `Invalid ENCRYPTION_IV length: expected 16 bytes, got ${iv.length} bytes`,
    );
  }
  return iv;
}

export function encrypt(value: string): string {
  const encryptionKey = getEncryptionKey();
  const initVector = getInitVector();

  const cipher = crypto.createCipheriv(
    ENCRYPTION_ALGORITHM,
    encryptionKey,
    initVector,
  );

  let encryptedData = cipher.update(value, 'utf-8', 'hex');
  encryptedData += cipher.final('hex');

  return encryptedData;
}

export function decrypt(value: string): string {
  const encryptionKey = getEncryptionKey();
  const initVector = getInitVector();

  const decipher = crypto.createDecipheriv(
    ENCRYPTION_ALGORITHM,
    encryptionKey,
    initVector,
  );

  let decryptedData = decipher.update(value, 'hex', 'utf-8');
  decryptedData += decipher.final('utf8');

  return decryptedData;
}

export function createSessionHash(sessionData: {
  currency: string;
  game_id: string;
  player_id: string;
  merchant_id: string;
  session_id: string;
  bet_limits?: RiskLevelBetLimits;
}): string {
  const jsonData = JSON.stringify(sessionData);
  return encrypt(jsonData);
}
