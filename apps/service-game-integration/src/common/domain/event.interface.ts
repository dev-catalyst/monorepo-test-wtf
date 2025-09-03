export enum EventType {
  GAME_SESSION_INITIALIZED = 'GAME_SESSION_INITIALIZED',
  GAME_SESSION_EXPIRED = 'GAME_SESSION_EXPIRED',
}

export abstract class Event<T> {
  public abstract readonly eventType: EventType;
  public readonly eventId: Readonly<string>;
  public readonly payload: Readonly<T>;

  constructor(eventId: string, payload: T) {
    this.eventId = eventId;
    this.payload = Object.freeze(payload);
  }
}
