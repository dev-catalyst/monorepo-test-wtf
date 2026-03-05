import { ShutdownAuditLogs } from '@wtfstudios/db-client-aggregator';

export interface IShutdownAuditRepository {
  create(data: {
    shutdown_id: string;
    action: string;
    actor_id?: string;
    details: Record<string, unknown>;
    ip_address?: string;
  }): Promise<ShutdownAuditLogs>;

  findByShutdownId(shutdownId: string): Promise<ShutdownAuditLogs[]>;
}
