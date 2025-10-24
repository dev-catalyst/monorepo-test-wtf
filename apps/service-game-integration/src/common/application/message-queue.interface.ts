import { Observable } from 'rxjs';

import { Event } from '@wtfstudios/common';

export interface IMessageQueue {
  subscribeToResponseOf(event: Event<string, unknown>): void;
  emit(event: Event<string, unknown>): void;
  requestWithResponse<TResult>(
    event: Event<string, unknown>,
  ): Observable<TResult>;
}
