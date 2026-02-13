import { Event } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { ShutdownLevel } from '../enums/shutdown-level.enum';

export interface ShutdownLiftedPayload {
  shutdownId: string;
  level: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  reason: string;
}

export class ShutdownLiftedEvent extends Event<
  EventType,
  ShutdownLiftedPayload
> {
  eventType = EventType.SHUTDOWN_LIFTED;
}
