import { Event } from './event.interface';

export interface IEventDispatcher {
  register(event: Event<unknown>): void;
  dispatchEvents(): void;
}
