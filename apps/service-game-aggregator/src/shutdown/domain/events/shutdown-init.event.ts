import { Event } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { ShutdownLevel } from '../enums/shutdown-level.enum';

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
