export abstract class Event<T, P> {
  public abstract readonly eventType: T;
  public readonly eventId: Readonly<string>;
  public readonly payload: Readonly<P>;

  constructor(eventId: string, payload: P) {
    this.eventId = eventId;
    this.payload = Object.freeze(payload);
  }
}
