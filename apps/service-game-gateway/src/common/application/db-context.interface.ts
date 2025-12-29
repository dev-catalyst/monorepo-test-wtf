import { IGameRoundRepository } from '../../game-round/application/boundaries/game-round-repository.interface';

export interface IDbContext {
  get gameRoundRepository(): IGameRoundRepository;

  startTransaction(): Promise<void>;

  commitTransaction(): Promise<void>;

  rollbackTransaction(): Promise<void>;
}
