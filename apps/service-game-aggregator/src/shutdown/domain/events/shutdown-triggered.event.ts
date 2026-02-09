import { Event } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { ShutdownLevel } from '../enums/shutdown-level.enum';

export interface ShutdownTriggeredEventPayload {
  shutdownId: string;
  level: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  reason: string;
  initiatedBy: string;
  initiatedAt: Date;
}

export class ShutdownTriggeredEvent extends Event<
  EventType,
  ShutdownTriggeredEventPayload
> {
  eventType = EventType.SHUTDOWN_TRIGGERED;
}
