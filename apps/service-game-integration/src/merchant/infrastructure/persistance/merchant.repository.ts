import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import { IMerchantRepository } from '../../application/boundaries/merchant-repository.interface';
import { Merchant } from '../../domain/entities/merchant.entity';
import { MerchantMapper } from './merchant.mapper';

@Injectable({ scope: Scope.REQUEST })
export class MerchantRepository
  extends PrismaRepository<'merchant'>
  implements IMerchantRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'merchant');
  }

  async get(args: Partial<Merchant>): Promise<Merchant | null> {
    const where = MerchantMapper.toWhereEntity(args);
    const response = await this.repositoryTx.findFirst({ where });

    return response ? MerchantMapper.toDto(response) : null;
  }
}
