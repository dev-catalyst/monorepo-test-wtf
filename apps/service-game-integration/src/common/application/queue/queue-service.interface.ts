import { Event } from '../../domain/event.interface';

export interface IQueueService {
  add(event: Event<unknown>): void;

  schedule(event: Event<unknown>, delay: number): void;
}
