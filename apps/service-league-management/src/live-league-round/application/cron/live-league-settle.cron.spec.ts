import { ModuleRef } from '@nestjs/core';

import * as Sentry from '@sentry/nestjs';

import { CommandToken, QueryToken } from '../../../common/di-tokens';
import type { IBettingGateway } from '../boundaries/betting-gateway.interface';
import { LiveLeagueSettleCronService } from './live-league-settle.cron';

jest.mock('@sentry/nestjs', () => ({
  captureException: jest.fn(),
}));

interface MockExecutable {
  execute: jest.Mock;
}

describe('LiveLeagueSettleCronService', () => {
  let service: LiveLeagueSettleCronService;
  let bettingGateway: jest.Mocked<IBettingGateway>;
  let moduleRef: jest.Mocked<ModuleRef>;
  let pendingRoundsQuery: MockExecutable;
  let settleCommand: MockExecutable;

  const pendingRound = {
    merchantId: 'm1',
    gameId: 'g1',
    sessionId: 's1',
    playerId: 'p1',
    roundId: 'r1',
    raceId: 'race-1',
    betId: 'bet-1',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    bettingGateway = {
      authenticate: jest.fn(),
      refreshToken: jest.fn(),
      placeBet: jest.fn(),
      getRaceResult: jest.fn(),
    };
    pendingRoundsQuery = { execute: jest.fn() };
    settleCommand = { execute: jest.fn() };
    moduleRef = {
      resolve: jest.fn().mockImplementation((token) => {
        if (token === QueryToken.GET_PENDING_LEAGUE_ROUNDS)
          return Promise.resolve(pendingRoundsQuery);
        if (token === CommandToken.LEAGUE_ROUND_SETTLE_GAME)
          return Promise.resolve(settleCommand);
        return Promise.reject(new Error(`unknown token: ${String(token)}`));
      }),
    } as unknown as jest.Mocked<ModuleRef>;

    service = new LiveLeagueSettleCronService(bettingGateway, moduleRef);
  });

  it('invokes fetchAndSettleResults on module init', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce([]);

    await service.onModuleInit();

    expect(moduleRef.resolve).toHaveBeenCalledWith(
      QueryToken.GET_PENDING_LEAGUE_ROUNDS,
    );
  });

  it('skips pending rounds missing raceId', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce([
      { ...pendingRound, raceId: '' },
    ]);

    await service.fetchAndSettleResults();

    expect(bettingGateway.getRaceResult).not.toHaveBeenCalled();
    expect(settleCommand.execute).not.toHaveBeenCalled();
  });

  it('skips settlement when the legacy gateway has no result yet', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce([pendingRound]);
    bettingGateway.getRaceResult.mockResolvedValueOnce(null);

    await service.fetchAndSettleResults();

    expect(settleCommand.execute).not.toHaveBeenCalled();
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('settles round with amount 0 when the player is not in the winner list', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce([pendingRound]);
    bettingGateway.getRaceResult.mockResolvedValueOnce([]);
    settleCommand.execute.mockResolvedValueOnce(undefined);

    await service.fetchAndSettleResults();

    expect(settleCommand.execute).toHaveBeenCalledWith(
      expect.objectContaining({ roundId: 'r1', amount: 0 }),
    );
  });

  it('returns early when there are no pending rounds without calling Sentry', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce([]);

    await service.fetchAndSettleResults();

    expect(bettingGateway.getRaceResult).not.toHaveBeenCalled();
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('returns early when the pending rounds query resolves to null', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce(null);

    await service.fetchAndSettleResults();

    expect(bettingGateway.getRaceResult).not.toHaveBeenCalled();
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('groups multiple rounds under the same race into one gateway call', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce([
      pendingRound,
      { ...pendingRound, roundId: 'r2', betId: 'bet-2' },
    ]);
    bettingGateway.getRaceResult.mockResolvedValueOnce([
      { betId: 'bet-1', totalPayout: '2000000' } as never,
    ]);

    await service.fetchAndSettleResults();

    expect(bettingGateway.getRaceResult).toHaveBeenCalledTimes(1);
    expect(settleCommand.execute).toHaveBeenCalledTimes(2);
  });

  it('settles rounds with winner payouts', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce([pendingRound]);
    bettingGateway.getRaceResult.mockResolvedValueOnce([
      { betId: 'bet-1', totalPayout: '1500000' } as never,
    ]);
    settleCommand.execute.mockResolvedValueOnce(undefined);

    await service.fetchAndSettleResults();

    expect(settleCommand.execute).toHaveBeenCalledWith(
      expect.objectContaining({ roundId: 'r1', amount: 1.5 }),
    );
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('skips round when settle command fails with an "already"-class error', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce([pendingRound]);
    bettingGateway.getRaceResult.mockResolvedValueOnce([]);
    settleCommand.execute.mockRejectedValueOnce(
      new Error('round already settled'),
    );

    await service.fetchAndSettleResults();

    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('reports real settle failures to Sentry with round tag', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce([pendingRound]);
    bettingGateway.getRaceResult.mockResolvedValueOnce([]);
    const error = new Error('db unreachable');
    settleCommand.execute.mockRejectedValueOnce(error);

    await service.fetchAndSettleResults();

    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      tags: { cron: 'live-league-settle', roundId: 'r1' },
    });
  });

  it('handles non-Error throws from settle command', async () => {
    pendingRoundsQuery.execute.mockResolvedValueOnce([pendingRound]);
    bettingGateway.getRaceResult.mockResolvedValueOnce([]);
    settleCommand.execute.mockRejectedValueOnce('plain string failure');

    await service.fetchAndSettleResults();

    expect(Sentry.captureException).toHaveBeenCalledWith(
      'plain string failure',
      {
        tags: { cron: 'live-league-settle', roundId: 'r1' },
      },
    );
  });

  it('reports outer cron failures to Sentry', async () => {
    const error = new Error('query boom');
    pendingRoundsQuery.execute.mockRejectedValueOnce(error);

    await service.fetchAndSettleResults();

    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      tags: { cron: 'live-league-settle' },
    });
  });

  it('handles non-Error outer failures', async () => {
    pendingRoundsQuery.execute.mockImplementationOnce(() => {
      throw 'total meltdown';
    });

    await service.fetchAndSettleResults();

    expect(Sentry.captureException).toHaveBeenCalledWith('total meltdown', {
      tags: { cron: 'live-league-settle' },
    });
  });

  it('handles outer Error without stack by passing undefined', async () => {
    const error = new Error('no stack');
    delete (error as { stack?: string }).stack;
    pendingRoundsQuery.execute.mockRejectedValueOnce(error);

    await service.fetchAndSettleResults();

    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      tags: { cron: 'live-league-settle' },
    });
  });
});
