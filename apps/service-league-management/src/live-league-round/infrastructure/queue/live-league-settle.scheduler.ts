import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

import { Queue } from 'bullmq';

import { DIToken } from '../../../common/di-tokens';
import { SETTLE_PENDING_ROUNDS_JOB } from './live-league-settle.processor';

const SCHEDULER_ID = 'live-league-settle-scheduler';

@Injectable()
export class LiveLeagueSettleScheduler implements OnApplicationBootstrap {
  private readonly _logger = new Logger(LiveLeagueSettleScheduler.name);

  constructor(
    @InjectQueue(DIToken.LEAGUE_SETTLE_DISPATCHER)
    private readonly _queue: Queue,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this._queue.upsertJobScheduler(
      SCHEDULER_ID,
      { every: 60_000 },
      {
        name: SETTLE_PENDING_ROUNDS_JOB,
        opts: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: true,
          removeOnFail: 100,
        },
      },
    );

    this._logger.log(
      `${DIToken.LEAGUE_SETTLE_DISPATCHER}; Registered scheduler → ${SCHEDULER_ID} (every 60s)`,
    );
  }
}
