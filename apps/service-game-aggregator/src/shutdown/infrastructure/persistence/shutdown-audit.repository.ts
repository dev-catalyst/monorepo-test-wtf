import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type { IShutdownAuditRepository } from '../../application/boundaries/shutdown-audit-repository.interface';
import type { ShutdownAuditLog } from '../../domain/entities/shutdown-audit-log.entity';
import { ShutdownAuditLogMapper } from './shutdown-audit-log.mapper';

@Injectable({ scope: Scope.REQUEST })
export class ShutdownAuditRepository
  extends PrismaRepository<'shutdownAuditLog'>
  implements IShutdownAuditRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'shutdownAuditLog');
  }

  async create(args: ShutdownAuditLog): Promise<ShutdownAuditLog> {
    const data = ShutdownAuditLogMapper.toCreateEntity(args);
    const result = await this.repositoryTx.create({ data });
    return ShutdownAuditLogMapper.toDto(result);
  }

  async findByShutdownId(shutdownId: string): Promise<ShutdownAuditLog[]> {
    const results = await this.repositoryTx.findMany({
      where: { shutdown_id: shutdownId },
      orderBy: { created_at: 'asc' },
    });
    return results.map(ShutdownAuditLogMapper.toDto);
  }
}
