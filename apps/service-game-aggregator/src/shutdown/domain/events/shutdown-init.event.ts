import { Event, ShutdownLevel } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';

export interface ShutdownInitPayload {
  shutdownId: string;
  level: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  reason: string;
}

export class ShutdownInitEvent extends Event<EventType, ShutdownInitPayload> {
  eventType = EventType.SHUTDOWN_INITIALIZED;
}
