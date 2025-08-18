import { Injectable } from '@nestjs/common';

import * as crypto from 'crypto';

const env = process.env;

@Injectable()
export class SecurityService {
  private readonly _securityConfig: {
    encryptionAlgorithm: string;
    encryptionIv: string;
    encryptionKey: string;
  } = {
    encryptionAlgorithm: env.ENCRYPTION_ALGORITHM || 'aes-256-cbc',
    encryptionIv: env.ENCRYPTION_IV || '123456',
    encryptionKey: env.ENCRYPTION_KEY || '123456',
  };

  public encrypt(value: string): string {
    const encryptionKey = Buffer.from(
      this._securityConfig.encryptionKey,
      'hex',
    );
    const initVector = Buffer.from(this._securityConfig.encryptionIv, 'hex');

    const cipher = crypto.createCipheriv(
      this._securityConfig.encryptionAlgorithm,
      encryptionKey,
      initVector,
    );

    let encryptedData = cipher.update(value, 'utf-8', 'hex');
    encryptedData += cipher.final('hex');

    return encryptedData;
  }

  public decrypt(value: string): string {
    const encryptionKey = Buffer.from(
      this._securityConfig.encryptionKey,
      'hex',
    );
    const initVector = Buffer.from(this._securityConfig.encryptionIv, 'hex');

    const decipher = crypto.createDecipheriv(
      this._securityConfig.encryptionAlgorithm,
      encryptionKey,
      initVector,
    );

    let decryptedData = decipher.update(value, 'hex', 'utf-8');
    decryptedData += decipher.final('utf8');

    return decryptedData;
  }
}
