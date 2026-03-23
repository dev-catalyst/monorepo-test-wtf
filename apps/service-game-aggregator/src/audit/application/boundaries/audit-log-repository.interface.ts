import { PaginationQueryInput } from '../../../common/application/query.interface';
import type { AuditLog } from '../../domain/entities/audit-log.entity';

export interface AuditLogFilters {
  service?: string;
  action?: string;
  actorType?: string;
  actorId?: string;
  resourceType?: string;
  resourceId?: string;
  merchantId?: string;
  sessionId?: string;
  requestId?: string;
  status?: string;
  startDate?: Date;
  endDate?: Date;
}

export interface IAuditLogRepository {
  create(data: AuditLog): Promise<AuditLog>;

  findWithFilters(
    filters: AuditLogFilters,
    pagination: PaginationQueryInput,
  ): Promise<{
    items: AuditLog[];
    total: number;
    page: number;
    pageSize: number;
  }>;
}
