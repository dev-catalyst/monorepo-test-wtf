import { Inject, Injectable, Logger } from '@nestjs/common';

import { type IGameRepository } from '../../../game/application/boundaries/game-repository.interface';
import { IDbContext } from '../../application/db-context.interface';
import { DbContextToken } from '../../di-tokens';

@Injectable()
export class DbContext implements IDbContext {
  private readonly _logger = new Logger(DbContext.name);

  constructor(
    @Inject(DbContextToken.GAME_REPOSITORY)
    private readonly _gameRepository: IGameRepository,
  ) {}

  get gameRepository(): IGameRepository {
    return this._gameRepository;
  }

  async startTransaction(): Promise<void> {
    this._logger.warn(`Method not implemented.`);
    // Implement transaction start logic here
  }

  async commitTransaction(): Promise<void> {
    this._logger.warn(`Method not implemented.`);
    // Implement transaction commit logic here
  }

  async rollbackTransaction(): Promise<void> {
    this._logger.warn(`Method not implemented.`);
    // Implement transaction rollback logic here
  }
}
