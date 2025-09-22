export enum EventType {
  GAME_SESSION_INITIALIZED = 'GAME_SESSION_INITIALIZED',
  GAME_SESSION_EXPIRED = 'GAME_SESSION_EXPIRED',
  TRANSACTION_BALANCE_REQUEST = 'TRANSACTION_BALANCE_REQUEST',
  TRANSACTION_BET_REQUEST = 'TRANSACTION_BET_REQUEST',
  TRANSACTION_WIN_REQUEST = 'TRANSACTION_WIN_REQUEST',
  TRANSACTION_REFUND_REQUEST = 'TRANSACTION_REFUND_REQUEST',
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
