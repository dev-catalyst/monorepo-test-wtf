import { LiveLeagueRoundEntity } from '../../domain/entities/live-league-round.entity';
import { LiveLeagueRoundStatus } from '../../domain/enums/live-league-round-status.enum';

export interface ILiveLeagueRoundRepository {
  get(
    args: Partial<LiveLeagueRoundEntity>,
  ): Promise<LiveLeagueRoundEntity | null>;
  getActive(
    args: Partial<LiveLeagueRoundEntity>,
  ): Promise<LiveLeagueRoundEntity | null>;
  create(entity: LiveLeagueRoundEntity): Promise<LiveLeagueRoundEntity>;
  updateStatus(
    roundId: string,
    fromStatus: LiveLeagueRoundStatus,
    toStatus: LiveLeagueRoundStatus,
  ): Promise<{ id: string; status: LiveLeagueRoundStatus; updatedAt: Date }>;
  findById(roundId: string): Promise<LiveLeagueRoundEntity | null>;
  getPendingRounds(): Promise<LiveLeagueRoundEntity[]>;
}
