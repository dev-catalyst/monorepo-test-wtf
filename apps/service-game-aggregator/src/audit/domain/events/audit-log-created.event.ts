import { type AuditLogEntry, Event } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';

export type AuditLogCreatedPayload = AuditLogEntry;

export class AuditLogCreatedEvent extends Event<
  EventType,
  AuditLogCreatedPayload
> {
  readonly eventType = EventType.AUDIT_LOG_CREATED;
}
