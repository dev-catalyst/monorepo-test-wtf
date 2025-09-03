import { Event, EventType } from '../../../common/domain/event.interface';

export interface GameSessionInitEventPayload {
  id: string;
}

export class GameSessionInitEvent extends Event<GameSessionInitEventPayload> {
  eventType = EventType.GAME_SESSION_INITIALIZED;
}
