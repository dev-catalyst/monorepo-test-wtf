import { Global, Module } from '@nestjs/common';

import { DIToken } from '../../di-tokens';
import { DatabaseClient } from './db-client.js';
import { DbContext } from './db-context';
import { TransactionContext } from './transaction-context';

@Global()
@Module({
  controllers: [],
  providers: [
    DatabaseClient,
    TransactionContext,
    {
      provide: DIToken.DB_CONTEXT,
      useClass: DbContext,
    },
  ],
  exports: [
    DatabaseClient,
    TransactionContext,
    {
      provide: DIToken.DB_CONTEXT,
      useClass: DbContext,
    },
  ],
})
export class DatabaseClientModule {}
