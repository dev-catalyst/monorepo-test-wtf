import { Global, Module } from '@nestjs/common';

import { QueryToken } from '../common/di-tokens';
import { ValidateApiKeyQuery } from './application/queries/validate-api-key.query';

@Global()
@Module({
  providers: [
    {
      provide: QueryToken.VALIDATE_API_KEY,
      useClass: ValidateApiKeyQuery,
    },
  ],
  exports: [QueryToken.VALIDATE_API_KEY],
})
export class ApiKeyModule {}
