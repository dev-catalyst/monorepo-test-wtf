import { createDecipheriv } from 'crypto';

/**
 * Decrypt base64-encoded data using AES-128-GCM
 * @param encryptionKey - The encryption key (must be 16 bytes for AES-128)
 * @param base64Data - The base64-encoded encrypted data
 * @returns The decrypted string
 */
export function decryptBase64(
  encryptionKey: string,
  base64Data: string,
): string {
  const binaryData = Buffer.from(base64Data, 'base64');

  const iv = binaryData.subarray(0, 12);
  const encrypted = binaryData.subarray(12);

  // Split encrypted data: last 16 bytes = tag, rest = actual ciphertext
  const tag = encrypted.subarray(encrypted.length - 16);
  const ciphertext = encrypted.subarray(0, encrypted.length - 16);

  const key = Buffer.from(encryptionKey, 'utf-8');

  const decipher = createDecipheriv('aes-128-gcm', key, iv);
  decipher.setAuthTag(tag);

  let decrypted = decipher.update(ciphertext);
  decrypted = Buffer.concat([decrypted, decipher.final()]);

  return decrypted.toString();
}
