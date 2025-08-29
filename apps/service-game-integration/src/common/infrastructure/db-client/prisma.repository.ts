import { Injectable } from '@nestjs/common';

import { DatabaseClient } from './db-client';

@Injectable()
export abstract class PrismaRepository<T extends keyof DatabaseClient> {
  protected readonly repository: DatabaseClient[T];

  protected constructor(
    protected readonly client: DatabaseClient,
    protected readonly modelName: T,
  ) {
    this.repository = this.client[modelName];
  }
}
