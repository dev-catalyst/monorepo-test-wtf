import { Event } from '@wtfstudios/common';

export interface IMessageQueue {
  emit(event: Event<string, unknown>): void;
}
