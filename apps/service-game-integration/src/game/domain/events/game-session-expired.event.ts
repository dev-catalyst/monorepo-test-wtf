import { Event, EventType } from '../../../common/domain/event.interface';

export interface GameSessionExpiredEventPayload {
  id: string;
}

export class GameSessionExpiredEvent extends Event<GameSessionExpiredEventPayload> {
  eventType = EventType.GAME_SESSION_EXPIRED;
}
