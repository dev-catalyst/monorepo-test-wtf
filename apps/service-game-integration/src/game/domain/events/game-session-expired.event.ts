import { Event } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';

export interface GameSessionExpiredEventPayload {
  id: string;
}

export class GameSessionExpiredEvent extends Event<
  EventType,
  GameSessionExpiredEventPayload
> {
  eventType = EventType.GAME_SESSION_EXPIRED;
}
