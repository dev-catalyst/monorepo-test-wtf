import { Event } from './event.interface';

export interface IEventDispatcher {
  register(event: Event<string, unknown>): void;
  dispatchEvents(): void;
}
