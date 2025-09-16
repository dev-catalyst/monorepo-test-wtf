import { Inject, Injectable, Logger } from '@nestjs/common';

import { type IGameRepository } from '../../../game/application/boundaries/game-repository.interface';
import { type IGameSessionRepository } from '../../../game/application/boundaries/game-session-repository.interface';
import { type IMerchantRepository } from '../../../merchant/application/boundaries/merchant-repository.interface';
import { type ITransactionRepository } from '../../../transaction/application/boundaries/transaction-repository.interface';
import { IDbContext } from '../../application/db-context.interface';
import { DbContextToken } from '../../di-tokens';

@Injectable()
export class DbContext implements IDbContext {
  private readonly _logger = new Logger(DbContext.name);

  constructor(
    @Inject(DbContextToken.GAME_REPOSITORY)
    private readonly _gameRepository: IGameRepository,
    @Inject(DbContextToken.GAME_SESSION_REPOSITORY)
    private readonly _gameSessionRepository: IGameSessionRepository,
    @Inject(DbContextToken.MERCHANT_REPOSITORY)
    private readonly _merchantRepository: IMerchantRepository,
    @Inject(DbContextToken.TRANSACTION_REPOSITORY)
    private readonly _transactionRepository: ITransactionRepository,
  ) {}

  get gameRepository(): IGameRepository {
    return this._gameRepository;
  }

  get gameSessionRepository(): IGameSessionRepository {
    return this._gameSessionRepository;
  }

  get merchantRepository(): IMerchantRepository {
    return this._merchantRepository;
  }

  get transactionRepository(): ITransactionRepository {
    return this._transactionRepository;
  }

  async startTransaction(): Promise<void> {
    this._logger.warn(`startTransaction;`);
    // Implement transaction start logic here
  }

  async commitTransaction(): Promise<void> {
    this._logger.warn(`commitTransaction;`);
    // Implement transaction commit logic here
  }

  async rollbackTransaction(): Promise<void> {
    this._logger.warn(`rollbackTransaction;`);
    // Implement transaction rollback logic here
  }
}
