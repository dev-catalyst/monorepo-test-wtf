import { IGameRoundRepository } from '../../game-round/application/boundaries/game-round-repository.interface';
import { IJackpotPoolRepository } from '../../jackpot-pool/application/boundaries/jackpot-pool-repository.interface';
import { ILiveLeagueRoundRepository } from '../../live-league-round/application/boundaries/live-league-round-repository.interface';
import { IPrizePoolRepository } from '../../prize-pool/application/boundaries/prize-pool-repository.interface';
import { IRaffleTicketRepository } from '../../raffle/application/boundaries/raffle-ticket-repository.interface';

export interface IDbContext {
  get liveLeagueRoundRepository(): ILiveLeagueRoundRepository;

  get gameRoundRepository(): IGameRoundRepository;

  get prizePoolRepository(): IPrizePoolRepository;

  get jackpotPoolRepository(): IJackpotPoolRepository;

  get raffleRepository(): IRaffleTicketRepository;

  get transactionClient(): unknown;

  startTransaction(): Promise<void>;

  commitTransaction(): Promise<void>;

  rollbackTransaction(): Promise<void>;
}
