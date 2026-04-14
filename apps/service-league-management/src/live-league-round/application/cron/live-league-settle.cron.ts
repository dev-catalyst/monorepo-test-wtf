import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { Cron, CronExpression } from '@nestjs/schedule';

import * as Sentry from '@sentry/nestjs';

import { CommandToken, DIToken, QueryToken } from '../../../common/di-tokens';
import type { IBettingGateway } from '../boundaries/betting-gateway.interface';

interface PendingRound {
  merchantId: string;
  gameId: string;
  sessionId: string;
  playerId: string;
  roundId: string;
  raceId: string;
  betId: string;
}

@Injectable()
export class LiveLeagueSettleCronService implements OnModuleInit {
  private readonly logger = new Logger(LiveLeagueSettleCronService.name);
  private isRunning = false;

  constructor(
    @Inject(DIToken.BETTING_GATEWAY)
    private readonly _bettingGateway: IBettingGateway,
    private readonly _moduleRef: ModuleRef,
  ) {}

  /**
   * 🚀 Runs once when the module is initialized
   */
  async onModuleInit() {
    await this.fetchAndSettleResults();
  }

  /**
   * 🕒 Runs every minute to fetch legacy results and settle pending rounds
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async fetchAndSettleResults(): Promise<void> {
    try {
      // request-scoped instances for this execution
      const getPendingLeagueRoundsQuery = await this._moduleRef.resolve(
        QueryToken.GET_PENDING_LEAGUE_ROUNDS,
      );
      const settleGameCommand = await this._moduleRef.resolve(
        CommandToken.LEAGUE_ROUND_SETTLE_GAME,
      );

      // 🧩 Fetch pending rounds from DB (using query)
      const pendingRounds = await getPendingLeagueRoundsQuery.execute(null);

      if (!pendingRounds?.length) {
        this.logger.debug('No pending rounds found.');
        return;
      }

      // 🧠 Group by raceId to minimize duplicate legacy API calls
      const raceGroups = new Map<string, PendingRound[]>();
      for (const round of pendingRounds) {
        if (!round.raceId) continue;
        let raceRounds = raceGroups.get(round.raceId);
        if (!raceRounds) {
          raceRounds = [];
          raceGroups.set(round.raceId, raceRounds);
        }
        raceRounds.push(round);
      }

      this.logger.debug(`Found ${raceGroups.size} races to process.`);

      // 🧩 For each race, get result from Legacy API and settle all bets
      for (const [raceId, rounds] of raceGroups.entries()) {
        const winnersList = await this._bettingGateway.getRaceResult(raceId);

        if (!winnersList) {
          this.logger.warn(`⚠️ No result yet for raceId=${raceId}`);
          continue;
        }

        const winnerMap = new Map(winnersList.map((w) => [w.betId, w]));

        this.logger.debug(
          `✅ Race ${raceId} resolved with winners=${JSON.stringify(winnerMap)}`,
          winnerMap,
        );

        for (const r of rounds) {
          try {
            const res = winnerMap.get(r.betId);

            await settleGameCommand.execute({
              merchantId: r.merchantId,
              gameId: r.gameId,
              sessionId: r.sessionId,
              playerId: r.playerId,
              roundId: r.roundId,
              amount: res ? Number(res.totalPayout) / 1e6 : 0,
            });

            this.logger.debug(`💰 Settled round ${r.roundId}`);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            if (!msg.toLowerCase().includes('already')) {
              this.logger.error(
                `❌ Error settling round ${r.roundId}: ${msg}`,
                err instanceof Error ? err.stack : undefined,
              );
              Sentry.captureException(err, {
                tags: { cron: 'live-league-settle', roundId: r.roundId },
              });
            }
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `❌ Cron failed: ${msg}`,
        err instanceof Error ? err.stack : undefined,
      );
      Sentry.captureException(err, {
        tags: { cron: 'live-league-settle' },
      });
    } finally {
      this.isRunning = false;
    }
  }
}
