import { Injectable, Scope } from '@nestjs/common';

import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { PrismaRepository } from '../../../common/infrastructure/db-client/prisma.repository';
import { TransactionContext } from '../../../common/infrastructure/db-client/transaction-context';
import type {
  AuditLogFilters,
  IAuditLogRepository,
} from '../../application/boundaries/audit-log-repository.interface';
import type { AuditLog } from '../../domain/entities/audit-log.entity';
import { AuditLogMapper } from './audit-log.mapper';

@Injectable({ scope: Scope.REQUEST })
export class AuditLogRepository
  extends PrismaRepository<'auditLog'>
  implements IAuditLogRepository
{
  constructor(
    protected readonly _client: DatabaseClient,
    protected readonly _transactionContext: TransactionContext,
  ) {
    super(_client, _transactionContext, 'auditLog');
  }

  async create(args: AuditLog): Promise<AuditLog> {
    const data = AuditLogMapper.toCreateEntity(args);
    const result = await this.repositoryTx.create({ data });
    return AuditLogMapper.toDto(result);
  }

  async findWithFilters(
    filters: AuditLogFilters,
    pagination: { page: number; pageSize: number },
  ): Promise<{
    items: AuditLog[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const where: Record<string, unknown> = {};

    if (filters.service) where.service = filters.service;
    if (filters.action) where.action = filters.action;
    if (filters.actorType) where.actor_type = filters.actorType;
    if (filters.actorId) where.actor_id = filters.actorId;
    if (filters.resourceType) where.resource_type = filters.resourceType;
    if (filters.resourceId) where.resource_id = filters.resourceId;
    if (filters.merchantId) where.merchant_id = filters.merchantId;
    if (filters.sessionId) where.session_id = filters.sessionId;
    if (filters.requestId) where.request_id = filters.requestId;
    if (filters.status) where.status = filters.status;
    if (filters.startDate || filters.endDate) {
      where.timestamp = {
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      };
    }

    const page = pagination.page ?? 1;
    const pageSize = Math.min(pagination.pageSize ?? 50, 100);

    const [items, total] = await Promise.all([
      this.repositoryTx.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.repositoryTx.count({ where }),
    ]);

    return { items: items.map(AuditLogMapper.toDto), total, page, pageSize };
  }
}
