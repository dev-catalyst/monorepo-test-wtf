import { Injectable, Scope } from '@nestjs/common';

import { ShutdownAuditLogs } from '@wtfstudios/db-client-aggregator';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IShutdownAuditRepository } from '../../application/boundaries/shutdown-audit-repository.interface';

@Injectable({ scope: Scope.REQUEST })
export class ShutdownAuditRepository
  extends PrismaRepository<'shutdownAuditLogs'>
  implements IShutdownAuditRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'shutdownAuditLogs');
  }

  async create(data: {
    shutdown_id: string;
    action: string;
    actor_id?: string;
    details: Record<string, unknown>;
    ip_address?: string;
  }): Promise<ShutdownAuditLogs> {
    return await this.repositoryTx.create({
      data,
    });
  }

  async findByShutdownId(shutdownId: string): Promise<ShutdownAuditLogs[]> {
    return await this.repositoryTx.findMany({
      where: {
        shutdown_id: shutdownId,
      },
      orderBy: {
        created_at: 'asc',
      },
    });
  }
}
