import { Prisma } from '@wtfstudios/db-client-league-management';

import { IGameRoundRepository } from '../../game-round/application/boundaries/game-round-repository.interface';
import { IJackpotPoolRepository } from '../../jackpot-pool/application/boundaries/jackpot-pool-repository.interface';
import { ILiveLeagueRoundRepository } from '../../live-league-round/application/boundaries/live-league-round-repository.interface';
import { IPrizePoolRepository } from '../../prize-pool/application/boundaries/prize-pool-repository.interface';

export interface IDbContext {
  get liveLeagueRoundRepository(): ILiveLeagueRoundRepository;

  get gameRoundRepository(): IGameRoundRepository;

  get prizePoolRepository(): IPrizePoolRepository;

  get jackpotPoolRepository(): IJackpotPoolRepository;

  get transactionClient(): Prisma.TransactionClient | null;

  startTransaction(): Promise<void>;

  commitTransaction(): Promise<void>;

  rollbackTransaction(): Promise<void>;
}
