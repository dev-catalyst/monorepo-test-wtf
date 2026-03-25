import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IApiKeyRepository } from '../../application/boundaries/api-key-repository.interface';
import { ApiKey } from '../../domain/entities/api-key.entity';
import { ApiKeyMapper } from './api-key.mapper';

@Injectable({ scope: Scope.REQUEST })
export class ApiKeyRepository
  extends PrismaRepository<'apiKey'>
  implements IApiKeyRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'apiKey');
  }

  async findByKeyHash(keyHash: string): Promise<ApiKey | null> {
    const result = await this.repositoryTx.findFirst({
      where: { key_hash: keyHash, is_active: true },
    });

    if (!result) {
      return null;
    }

    return ApiKeyMapper.toDto(result);
  }

  async updateLastUsed(id: string): Promise<void> {
    await this.repositoryTx.update({
      where: { id },
      data: { last_used_at: new Date() },
    });
  }
}
