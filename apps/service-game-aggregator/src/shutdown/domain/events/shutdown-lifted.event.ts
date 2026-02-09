import { Event } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { ShutdownLevel } from '../enums/shutdown-level.enum';

export interface ShutdownLiftedEventPayload {
  shutdownId: string;
  level: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  liftedBy: string;
  liftedAt: Date;
}

export class ShutdownLiftedEvent extends Event<
  EventType,
  ShutdownLiftedEventPayload
> {
  eventType = EventType.SHUTDOWN_LIFTED;
}
