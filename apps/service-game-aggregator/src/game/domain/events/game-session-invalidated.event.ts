import { Event } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';

export interface GameSessionInvalidatedEventPayload {
  id: string;
}

export class GameSessionInvalidatedEvent extends Event<
  EventType,
  GameSessionInvalidatedEventPayload
> {
  eventType = EventType.GAME_SESSION_INVALIDATED;
}
