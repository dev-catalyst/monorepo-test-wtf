import { IGameRoundRepository } from '../../game-round/application/boundaries/game-round-repository.interface';
import { IGameSeedRepository } from '../../seed/application/boundaries/game-seed-repository.interface';

export interface IDbContext {
  get gameRoundRepository(): IGameRoundRepository;

  get gameSeedRepository(): IGameSeedRepository;

  startTransaction(): Promise<void>;

  commitTransaction(): Promise<void>;

  rollbackTransaction(): Promise<void>;
}
