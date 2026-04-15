import { getQueueToken } from '@nestjs/bullmq';
import { Test, TestingModule } from '@nestjs/testing';

import { DIToken } from '../../../common/di-tokens';
import { SETTLE_PENDING_ROUNDS_JOB } from './live-league-settle.processor';
import { LiveLeagueSettleScheduler } from './live-league-settle.scheduler';

describe('LiveLeagueSettleScheduler', () => {
  let scheduler: LiveLeagueSettleScheduler;
  const mockQueue = { upsertJobScheduler: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LiveLeagueSettleScheduler,
        {
          provide: getQueueToken(DIToken.LEAGUE_SETTLE_DISPATCHER),
          useValue: mockQueue,
        },
      ],
    }).compile();

    scheduler = module.get(LiveLeagueSettleScheduler);
  });

  it('registers a 60s repeatable scheduler with retry opts', async () => {
    mockQueue.upsertJobScheduler.mockResolvedValue(undefined);

    await scheduler.onApplicationBootstrap();

    expect(mockQueue.upsertJobScheduler).toHaveBeenCalledWith(
      'live-league-settle-scheduler',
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
  });
});
