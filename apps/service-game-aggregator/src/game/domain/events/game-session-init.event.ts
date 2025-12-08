import { Event } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';

export interface GameSessionInitEventPayload {
  id: string;
}

export class GameSessionInitEvent extends Event<
  EventType,
  GameSessionInitEventPayload
> {
  eventType = EventType.GAME_SESSION_INITIALIZED;
}
