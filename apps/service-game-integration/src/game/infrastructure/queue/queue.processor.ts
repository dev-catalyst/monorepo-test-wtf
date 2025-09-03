import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject } from '@nestjs/common';

import { Job } from 'bullmq';

import { type IQueueService } from '../../../common/application/queue/queue-service.interface';
import { DIToken } from '../../../common/di-tokens';
import { EventType } from '../../../common/domain/event.interface';
import { GameSessionExpiredEvent } from '../../domain/events/game-session-expired.event';
import { GameSessionInitEventPayload } from '../../domain/events/game-session-init.event';

@Processor(DIToken.EVENT_DISPATCHER)
export class QueueProcessor extends WorkerHost {
  constructor(
    @Inject(DIToken.QUEUE_SERVICE)
    private readonly _queueService: IQueueService,
  ) {
    super();
  }

  async process(job: Job<unknown, unknown, string>): Promise<void> {
    switch (job.name) {
      case EventType.GAME_SESSION_INITIALIZED: {
        const { id } = job.data as GameSessionInitEventPayload;
        this._queueService.schedule(
          new GameSessionExpiredEvent(
            `${EventType.GAME_SESSION_EXPIRED}:${id}`,
            {
              id,
            },
          ),
          60 * 1000,
        );
        console.log('Post init actions started');
        break;
      }
      case EventType.GAME_SESSION_EXPIRED:
        console.log(job.data);
        console.log('Game session expired. Post expiration actions started');
        break;
      default:
        // No operation for unrecognized job types
        break;
    }
  }
}
