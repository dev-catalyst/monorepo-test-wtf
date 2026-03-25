import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
  Scope,
  UnauthorizedException,
} from '@nestjs/common';

import * as Sentry from '@sentry/node';

import type { IApiKeyRepository } from '../../../api-key/application/boundaries/api-key-repository.interface';
import type { IValidateApiKeyQuery } from '../../../api-key/application/queries/validate-api-key.query';
import { DbContextToken, QueryToken } from '../../di-tokens';

const API_KEY_REGEX = /^[0-9a-f]{64}$/;

@Injectable({ scope: Scope.REQUEST })
export class AdminGuard implements CanActivate {
  private readonly _logger = new Logger(AdminGuard.name);

  constructor(
    @Inject(QueryToken.VALIDATE_API_KEY)
    private readonly _validateApiKey: IValidateApiKeyQuery,
    @Inject(DbContextToken.API_KEY_REPOSITORY)
    private readonly _apiKeyRepository: IApiKeyRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'] as string | undefined;

    if (!apiKey || !API_KEY_REGEX.test(apiKey)) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const validatedKey = await this._validateApiKey.execute({ key: apiKey });

    if (!validatedKey) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Attach API key identity to request for audit logging
    request['apiKey'] = validatedKey;

    // Fire-and-forget: update last_used_at
    this._apiKeyRepository.updateLastUsed(validatedKey.id).catch((err) => {
      this._logger.error('Failed to update API key last_used_at', err);
      Sentry.captureException(err);
    });

    return true;
  }
}
