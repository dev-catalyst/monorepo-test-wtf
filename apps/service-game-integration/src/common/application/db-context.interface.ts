import { IGameRepository } from '../../game/application/boundaries/game-repository.interface';

export interface IDbContext {
  get gameRepository(): IGameRepository;

  startTransaction(): Promise<void>;

  commitTransaction(): Promise<void>;

  rollbackTransaction(): Promise<void>;
}
