import { Observable } from 'rxjs';

import { Event } from '../domain/event.interface';

export interface IMessageQueue {
  subscribeToResponseOf(event: Event<unknown>): void;
  emit(event: Event<unknown>): void;
  requestWithResponse<TResult>(event: Event<unknown>): Observable<TResult>;
}
