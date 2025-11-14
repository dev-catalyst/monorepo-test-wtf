import { Injectable, Scope } from '@nestjs/common';

import { Prisma } from '@wtfstudios/db-client-league-management';

@Injectable({ scope: Scope.REQUEST })
export class TransactionContext {
  private _transactionClient: Prisma.TransactionClient | null = null;

  get transactionClient(): Prisma.TransactionClient | null {
    return this._transactionClient;
  }

  set transactionClient(client: Prisma.TransactionClient | null) {
    this._transactionClient = client;
  }

  get isInTransaction(): boolean {
    return this._transactionClient !== null;
  }
}
