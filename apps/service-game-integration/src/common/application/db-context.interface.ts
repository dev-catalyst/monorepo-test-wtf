import { IGameRepository } from '../../game/application/boundaries/game-repository.interface';
import { IGameSessionRepository } from '../../game/application/boundaries/game-session-repository.interface';
import { IMerchantRepository } from '../../merchant/application/boundaries/merchant-repository.interface';

export interface IDbContext {
  get gameRepository(): IGameRepository;

  get gameSessionRepository(): IGameSessionRepository;

  get merchantRepository(): IMerchantRepository;

  startTransaction(): Promise<void>;

  commitTransaction(): Promise<void>;

  rollbackTransaction(): Promise<void>;
}
