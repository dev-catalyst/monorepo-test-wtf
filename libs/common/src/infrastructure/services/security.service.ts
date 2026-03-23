import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import * as crypto from 'node:crypto';

@Injectable()
export class SecurityService {
  constructor(private readonly _configService: ConfigService) {}

  private getEncryptionKey(): Buffer {
    const keyHex = this._configService.get<string>('ENCRYPTION_KEY');
    if (!keyHex) {
      throw new Error(
        'ENCRYPTION_KEY is not configured. Please set a 32-byte (64 hex characters) encryption key.',
      );
    }
    const key = Buffer.from(keyHex, 'hex');
    if (key.length !== 32) {
      throw new Error(
        `Invalid ENCRYPTION_KEY length: expected 32 bytes (64 hex characters), got ${key.length} bytes. ` +
          `Current hex string length: ${keyHex.length} characters.`,
      );
    }
    return key;
  }

  private getInitVector(): Buffer {
    const ivHex = this._configService.get<string>('ENCRYPTION_IV');
    if (!ivHex) {
      throw new Error(
        'ENCRYPTION_IV is not configured. Please set a 16-byte (32 hex characters) initialization vector.',
      );
    }
    const iv = Buffer.from(ivHex, 'hex');
    if (iv.length !== 16) {
      throw new Error(
        `Invalid ENCRYPTION_IV length: expected 16 bytes (32 hex characters), got ${iv.length} bytes. ` +
          `Current hex string length: ${ivHex.length} characters.`,
      );
    }
    return iv;
  }

  public encrypt(value: string): string {
    const encryptionKey = this.getEncryptionKey();
    const initVector = this.getInitVector();

    const cipher = crypto.createCipheriv(
      this._configService.get<string>('ENCRYPTION_ALGORITHM') || 'aes-256-cbc',
      encryptionKey,
      initVector,
    );

    let encryptedData = cipher.update(value, 'utf-8', 'hex');
    encryptedData += cipher.final('hex');

    return encryptedData;
  }

  public decrypt(value: string): string {
    const encryptionKey = this.getEncryptionKey();
    const initVector = this.getInitVector();

    const decipher = crypto.createDecipheriv(
      this._configService.get<string>('ENCRYPTION_ALGORITHM') || 'aes-256-cbc',
      encryptionKey,
      initVector,
    );

    let decryptedData = decipher.update(value, 'hex', 'utf-8');
    decryptedData += decipher.final('utf8');

    return decryptedData;
  }
}
