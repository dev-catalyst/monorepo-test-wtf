import { Inject, Injectable, Scope } from '@nestjs/common';

import { createHash } from 'crypto';

import { DbContextToken } from '../../../common/di-tokens';
import type { IApiKeyRepository } from '../boundaries/api-key-repository.interface';
import {
  ValidateApiKeyQueryInput,
  ValidateApiKeyQueryOutput,
} from './dto/validate-api-key.dto';

export interface IValidateApiKeyQuery {
  execute(
    args: ValidateApiKeyQueryInput,
  ): Promise<ValidateApiKeyQueryOutput | null>;
}

@Injectable({ scope: Scope.REQUEST })
export class ValidateApiKeyQuery implements IValidateApiKeyQuery {
  constructor(
    @Inject(DbContextToken.API_KEY_REPOSITORY)
    private readonly _apiKeyRepository: IApiKeyRepository,
  ) {}

  async execute(
    input: ValidateApiKeyQueryInput,
  ): Promise<ValidateApiKeyQueryOutput | null> {
    const keyHash = createHash('sha256').update(input.key).digest('hex');
    return this._apiKeyRepository.findByKeyHash(keyHash);
  }
}
