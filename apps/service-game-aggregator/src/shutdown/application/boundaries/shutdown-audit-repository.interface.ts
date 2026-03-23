import type { ShutdownAuditLog } from '../../domain/entities/shutdown-audit-log.entity';

export interface IShutdownAuditRepository {
  create(data: ShutdownAuditLog): Promise<ShutdownAuditLog>;

  findByShutdownId(shutdownId: string): Promise<ShutdownAuditLog[]>;
}
