import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';

import { Job } from 'bullmq';

import { type IMessageQueue } from '../../../common/application/message-queue.interface';
import { SESSION_EXPIRY_JOB } from '../../../common/application/session.config';
import { DIToken } from '../../../common/di-tokens';
import { EventType } from '../../../common/domain/event.interface';
import { DatabaseClient } from '../../../common/infrastructure/db-client/db-client';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';
import { GameSessionExpiredEvent } from '../../domain/events/game-session-expired.event';

@Processor(DIToken.JOB_DISPATCHER)
export class SessionExpirationProcessor extends WorkerHost {
  private readonly _logger = new Logger(SessionExpirationProcessor.name);

  constructor(
    private readonly _databaseClient: DatabaseClient,
    @Inject(DIToken.MESSAGE_QUEUE_SERVICE)
    private readonly _messageQueue: IMessageQueue,
  ) {
    super();
  }

  async process(job: Job<{ sessionId: string }>): Promise<void> {
    if (job.name !== SESSION_EXPIRY_JOB) {
      return;
    }

    const { sessionId } = job.data;
    this._logger.log(`JOB_DISPATCHER:${job.id}; Processing`);

    const session = await this._databaseClient.gameSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      this._logger.warn(
        `JOB_DISPATCHER:${job.id}; Session ${sessionId} not found`,
      );
      return;
    }

    if (session.status !== GameSessionStatus.ACTIVE) {
      this._logger.debug(
        `JOB_DISPATCHER:${job.id}; Session ${sessionId} is not ACTIVE (status: ${session.status})`,
      );
      return;
    }

    await this._databaseClient.gameSession.update({
      where: { id: sessionId },
      data: { status: GameSessionStatus.EXPIRED },
    });

    this._messageQueue.emit(
      new GameSessionExpiredEvent(EventType.GAME_SESSION_EXPIRED, {
        id: sessionId,
      }),
    );

    this._logger.log(`JOB_DISPATCHER:${job.id}; Session ${sessionId} expired`);
  }
}
