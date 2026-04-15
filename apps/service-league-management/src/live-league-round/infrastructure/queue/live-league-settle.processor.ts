import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';

import * as Sentry from '@sentry/nestjs';
import { Job } from 'bullmq';

import { CommandToken, DIToken, QueryToken } from '../../../common/di-tokens';
import type { IBettingGateway } from '../../application/boundaries/betting-gateway.interface';
import type { WinnerPayout } from '../../domain/types/bet-request.interface';

const SENTRY_PROCESSOR_TAG = 'live-league-settle';

export const SETTLE_PENDING_ROUNDS_JOB = 'settle-pending-league-rounds';

interface PendingRound {
  merchantId: string;
  gameId: string;
  sessionId: string;
  playerId: string;
  roundId: string;
  raceId: string;
  betId: string;
}

interface SettleCommand {
  execute(input: {
    merchantId: string;
    gameId: string;
    sessionId: string;
    playerId: string;
    roundId: string;
    amount: number;
  }): Promise<unknown>;
}

interface GetPendingRoundsQuery {
  execute(input: null): Promise<PendingRound[] | undefined>;
}

@Processor(DIToken.LEAGUE_SETTLE_DISPATCHER)
export class LiveLeagueSettleProcessor extends WorkerHost {
  private readonly _logger = new Logger(LiveLeagueSettleProcessor.name);

  constructor(
    @Inject(DIToken.BETTING_GATEWAY)
    private readonly _bettingGateway: IBettingGateway,
    private readonly _moduleRef: ModuleRef,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    if (job.name !== SETTLE_PENDING_ROUNDS_JOB) {
      throw new Error(
        `LiveLeagueSettleProcessor received unexpected job name "${job.name}" on queue "${DIToken.LEAGUE_SETTLE_DISPATCHER}"`,
      );
    }

    try {
      await this._runSettlement();
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this._logger.error(`❌ Settle job failed: ${error.message}`, error.stack);
      Sentry.captureException(err, {
        tags: { processor: SENTRY_PROCESSOR_TAG },
      });
      throw err;
    }
  }

  private async _runSettlement(): Promise<void> {
    const pendingRounds = await this._loadPendingRounds();
    if (!pendingRounds.length) {
      this._logger.debug('No pending rounds found.');
      return;
    }

    const raceGroups = this._groupByRace(pendingRounds);
    this._logger.debug(`Found ${raceGroups.size} races to process.`);

    const settleGameCommand = await this._moduleRef.resolve<
      string,
      SettleCommand
    >(CommandToken.LEAGUE_ROUND_SETTLE_GAME);

    let hadErrors = false;
    for (const [raceId, rounds] of raceGroups.entries()) {
      const raceFailed = await this._settleRace(
        raceId,
        rounds,
        settleGameCommand,
      );
      hadErrors = hadErrors || raceFailed;
    }

    if (hadErrors) {
      throw new Error('One or more rounds failed to settle');
    }
  }

  private async _loadPendingRounds(): Promise<PendingRound[]> {
    const query = await this._moduleRef.resolve<string, GetPendingRoundsQuery>(
      QueryToken.GET_PENDING_LEAGUE_ROUNDS,
    );
    const rounds = await query.execute(null);
    return rounds ?? [];
  }

  private _groupByRace(rounds: PendingRound[]): Map<string, PendingRound[]> {
    const groups = new Map<string, PendingRound[]>();
    for (const round of rounds) {
      if (!round.raceId) continue;
      const existing = groups.get(round.raceId);
      if (existing) {
        existing.push(round);
      } else {
        groups.set(round.raceId, [round]);
      }
    }
    return groups;
  }

  private async _settleRace(
    raceId: string,
    rounds: PendingRound[],
    settleGameCommand: SettleCommand,
  ): Promise<boolean> {
    const winnersList = await this._bettingGateway.getRaceResult(raceId);
    if (!winnersList) {
      this._logger.warn(`⚠️ No result yet for raceId=${raceId}`);
      return false;
    }

    const winnerMap = new Map(winnersList.map((w) => [w.betId, w]));
    this._logger.debug(
      `✅ Race ${raceId} resolved with winnersCount=${winnersList.length}, winners=${JSON.stringify(
        Object.fromEntries(winnerMap),
      )}`,
    );

    let hadErrors = false;
    for (const round of rounds) {
      const failed = await this._settleRound(
        round,
        winnerMap.get(round.betId),
        settleGameCommand,
      );
      hadErrors = hadErrors || failed;
    }
    return hadErrors;
  }

  private async _settleRound(
    round: PendingRound,
    payout: WinnerPayout | undefined,
    settleGameCommand: SettleCommand,
  ): Promise<boolean> {
    try {
      await settleGameCommand.execute({
        merchantId: round.merchantId,
        gameId: round.gameId,
        sessionId: round.sessionId,
        playerId: round.playerId,
        roundId: round.roundId,
        amount: payout ? Number(payout.totalPayout) / 1e6 : 0,
      });
      this._logger.debug(`💰 Settled round ${round.roundId}`);
      return false;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      const msg = error.message || '';
      if (msg.toLowerCase().includes('already')) {
        return false;
      }
      this._logger.error(
        `❌ Error settling round ${round.roundId} raceId=${round.raceId} betId=${round.betId}: ${msg}`,
        error.stack,
      );
      Sentry.captureException(err, {
        tags: {
          processor: SENTRY_PROCESSOR_TAG,
          roundId: round.roundId,
          raceId: round.raceId,
          betId: round.betId,
        },
      });
      return true;
    }
  }
}
