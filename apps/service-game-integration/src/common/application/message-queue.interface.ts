import { Event } from '../domain/event.interface';

export interface IMessageQueue {
  emit(event: Event<unknown>): void;
}
