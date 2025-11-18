import { Injectable, Logger } from '@nestjs/common';

import { Query } from '../../../common/application/query.interface';

interface PendingLeagueRound {
  merchantId: string;
  gameId: string;
  sessionId: string;
  playerId: string;
  roundId: string;
  raceId: string;
  betAmount: number;
  betId: string;
}

@Injectable()
export class GetPendingLeagueRoundsQuery extends Query<
  null,
  PendingLeagueRound[]
> {
  private readonly _logger = new Logger(GetPendingLeagueRoundsQuery.name);

  constructor() {
    super();
  }

  /**
   * Fetch all live league rounds that have placed bets but are not yet settled.
   */
  protected async implementation(): Promise<PendingLeagueRound[]> {
    try {
      const pendingRounds =
        await this._dbContext.liveLeagueRoundRepository.getPendingRounds();

      this._logger.debug(`Found ${pendingRounds.length} pending league rounds`);

      // Map repository DTOs to query DTO shape
      return pendingRounds.map((r) => ({
        merchantId: r.merchantId,
        gameId: r.gameId,
        sessionId: r.sessionId,
        playerId: r.playerId,
        roundId: r.gameRoundId,
        raceId: r.raceId,
        betAmount: r.betAmount,
        betId: r.betId,
      }));
    } catch (err) {
      this._logger.error('Error fetching pending league rounds', err);
      throw err;
    }
  }
}
