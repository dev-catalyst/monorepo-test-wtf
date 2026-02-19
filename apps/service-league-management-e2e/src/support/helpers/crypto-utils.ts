import { createCipheriv, randomBytes } from 'crypto';

/**
 * Encrypt data using AES-128-GCM and return as base64.
 * Matches the decryptBase64 function in the service.
 * Format: base64(iv[12] + ciphertext + authTag[16])
 */
export function encryptGameResult(encryptionKey: string, data: string): string {
  const key = Buffer.from(encryptionKey, 'utf-8');
  const iv = randomBytes(12);

  const cipher = createCipheriv('aes-128-gcm', key, iv);

  const encrypted = Buffer.concat([
    cipher.update(data, 'utf-8'),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  // Format: iv + ciphertext + authTag
  const combined = Buffer.concat([iv, encrypted, authTag]);
  return combined.toString('base64');
}
