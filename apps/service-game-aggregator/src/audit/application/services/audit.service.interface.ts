import type {
  AuditLogEntry,
  Event,
  IEventDispatcher,
} from '@wtfstudios/common';

import type { IDbContext } from '../../../common/application/db-context.interface';

export interface IAuditService {
  log(dbContext: IDbContext, entry: AuditLogEntry): Promise<void>;

  logAsync(
    entry: AuditLogEntry,
    eventDispatcher: IEventDispatcher,
    EventClass: new (
      eventId: string,
      payload: AuditLogEntry,
    ) => Event<string, AuditLogEntry>,
  ): void;
}
