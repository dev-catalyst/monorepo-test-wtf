import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from './db-client';
import { TransactionContext } from './transaction-context';

@Injectable({ scope: Scope.REQUEST })
export abstract class PrismaRepository<T extends keyof DatabaseClient> {
  protected readonly repository: DatabaseClient[T];

  protected constructor(
    protected readonly client: DatabaseClient,
    protected readonly transactionContext: TransactionContext,
    protected readonly modelName: T,
  ) {
    this.repository = this.client[modelName];
  }

  /**
   * Get the database client (transaction client if in a transaction, otherwise regular client)
   */
  protected get transactionClient(): DatabaseClient {
    return (this.transactionContext.transactionClient as any) || this.client;
  }

  /**
   * Get the repository for the current context (uses transaction client if available)
   */
  protected get repositoryTx() {
    return this.transactionClient[this.modelName];
  }
}
