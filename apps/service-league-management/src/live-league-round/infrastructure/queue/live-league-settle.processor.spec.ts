import { ModuleRef } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';

import * as Sentry from '@sentry/nestjs';
import { Job } from 'bullmq';

import { CommandToken, DIToken, QueryToken } from '../../../common/di-tokens';
import { IBettingGateway } from '../../application/boundaries/betting-gateway.interface';
import {
  LiveLeagueSettleProcessor,
  SETTLE_PENDING_ROUNDS_JOB,
} from './live-league-settle.processor';

jest.mock('@sentry/nestjs', () => ({
  captureException: jest.fn(),
}));

describe('LiveLeagueSettleProcessor', () => {
  let processor: LiveLeagueSettleProcessor;

  const mockBettingGateway: jest.Mocked<IBettingGateway> = {
    authenticate: jest.fn(),
    refreshToken: jest.fn(),
    placeBet: jest.fn(),
    getRaceResult: jest.fn(),
  };

  const mockPendingQuery = { execute: jest.fn() };
  const mockSettleCommand = { execute: jest.fn() };

  const mockModuleRef = {
    resolve: jest.fn(async (token: string) => {
      if (token === QueryToken.GET_PENDING_LEAGUE_ROUNDS) {
        return mockPendingQuery;
      }
      if (token === CommandToken.LEAGUE_ROUND_SETTLE_GAME) {
        return mockSettleCommand;
      }
      throw new Error(`Unexpected token: ${token}`);
    }),
  };

  const createRound = (overrides: Record<string, string> = {}) => ({
    merchantId: 'merchant-1',
    gameId: 'game-1',
    sessionId: 'session-1',
    playerId: 'player-1',
    roundId: 'round-1',
    raceId: 'race-1',
    betId: 'bet-1',
    ...overrides,
  });

  const createJob = (name = SETTLE_PENDING_ROUNDS_JOB) =>
    ({ name, data: {} }) as unknown as Job;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LiveLeagueSettleProcessor,
        { provide: DIToken.BETTING_GATEWAY, useValue: mockBettingGateway },
        { provide: ModuleRef, useValue: mockModuleRef },
      ],
    }).compile();

    processor = module.get(LiveLeagueSettleProcessor);
  });

  it('throws on unexpected job name', async () => {
    await expect(processor.process(createJob('other-job'))).rejects.toThrow(
      /unexpected job name/i,
    );
    expect(mockPendingQuery.execute).not.toHaveBeenCalled();
  });

  it('returns early when no pending rounds', async () => {
    mockPendingQuery.execute.mockResolvedValue([]);

    await processor.process(createJob());

    expect(mockBettingGateway.getRaceResult).not.toHaveBeenCalled();
    expect(mockSettleCommand.execute).not.toHaveBeenCalled();
  });

  it('returns early when query returns undefined', async () => {
    mockPendingQuery.execute.mockResolvedValue(undefined);

    await processor.process(createJob());

    expect(mockBettingGateway.getRaceResult).not.toHaveBeenCalled();
  });

  it('skips rounds without raceId when grouping', async () => {
    mockPendingQuery.execute.mockResolvedValue([
      createRound({ raceId: '' }),
      createRound({ raceId: 'race-1', betId: 'bet-1' }),
    ]);
    mockBettingGateway.getRaceResult.mockResolvedValue([
      {
        betId: 'bet-1',
        totalPayout: '2000000',
      } as never,
    ]);
    mockSettleCommand.execute.mockResolvedValue(undefined);

    await processor.process(createJob());

    expect(mockBettingGateway.getRaceResult).toHaveBeenCalledTimes(1);
    expect(mockSettleCommand.execute).toHaveBeenCalledTimes(1);
    expect(mockSettleCommand.execute).toHaveBeenCalledWith(
      expect.objectContaining({ roundId: 'round-1', amount: 2 }),
    );
  });

  it('groups multiple rounds under the same raceId', async () => {
    mockPendingQuery.execute.mockResolvedValue([
      createRound({ roundId: 'round-1', betId: 'bet-1' }),
      createRound({ roundId: 'round-2', betId: 'bet-2' }),
    ]);
    mockBettingGateway.getRaceResult.mockResolvedValue([
      { betId: 'bet-1', totalPayout: '1000000' } as never,
    ]);
    mockSettleCommand.execute.mockResolvedValue(undefined);

    await processor.process(createJob());

    expect(mockBettingGateway.getRaceResult).toHaveBeenCalledTimes(1);
    expect(mockSettleCommand.execute).toHaveBeenCalledTimes(2);
    expect(mockSettleCommand.execute).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ roundId: 'round-1', amount: 1 }),
    );
    expect(mockSettleCommand.execute).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ roundId: 'round-2', amount: 0 }),
    );
  });

  it('skips race when gateway returns null', async () => {
    mockPendingQuery.execute.mockResolvedValue([createRound()]);
    mockBettingGateway.getRaceResult.mockResolvedValue(null);

    await processor.process(createJob());

    expect(mockSettleCommand.execute).not.toHaveBeenCalled();
  });

  it('swallows "already" errors without marking job failed or capturing Sentry', async () => {
    mockPendingQuery.execute.mockResolvedValue([createRound()]);
    mockBettingGateway.getRaceResult.mockResolvedValue([
      { betId: 'bet-1', totalPayout: '1000000' } as never,
    ]);
    mockSettleCommand.execute.mockRejectedValue(
      new Error('Round already settled'),
    );

    await expect(processor.process(createJob())).resolves.toBeUndefined();
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('throws when a non-"already" error occurs during settle', async () => {
    mockPendingQuery.execute.mockResolvedValue([createRound()]);
    mockBettingGateway.getRaceResult.mockResolvedValue([
      { betId: 'bet-1', totalPayout: '1000000' } as never,
    ]);
    mockSettleCommand.execute.mockRejectedValue(new Error('boom'));

    await expect(processor.process(createJob())).rejects.toThrow(
      /One or more rounds failed to settle/,
    );
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        tags: expect.objectContaining({
          processor: 'live-league-settle',
          roundId: 'round-1',
          raceId: 'race-1',
          betId: 'bet-1',
        }),
      }),
    );
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        tags: { processor: 'live-league-settle' },
      }),
    );
  });

  it('captures outer failure (e.g. query throws) to Sentry and rethrows', async () => {
    mockPendingQuery.execute.mockRejectedValue(new Error('db down'));

    await expect(processor.process(createJob())).rejects.toThrow(/db down/);
    expect(Sentry.captureException).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        tags: { processor: 'live-league-settle' },
      }),
    );
  });

  it('wraps non-Error throwables', async () => {
    mockPendingQuery.execute.mockResolvedValue([createRound()]);
    mockBettingGateway.getRaceResult.mockResolvedValue([
      { betId: 'bet-1', totalPayout: '1000000' } as never,
    ]);
    mockSettleCommand.execute.mockRejectedValue('string error');

    await expect(processor.process(createJob())).rejects.toThrow(
      /One or more rounds failed to settle/,
    );
  });

  it('passes amount=0 when there is no matching winner payout', async () => {
    mockPendingQuery.execute.mockResolvedValue([createRound()]);
    mockBettingGateway.getRaceResult.mockResolvedValue([
      { betId: 'other-bet', totalPayout: '5000000' } as never,
    ]);
    mockSettleCommand.execute.mockResolvedValue(undefined);

    await processor.process(createJob());

    expect(mockSettleCommand.execute).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 0 }),
    );
  });
});
