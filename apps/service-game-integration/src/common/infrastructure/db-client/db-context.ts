import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import { Prisma } from '@wtfstudios/db-client-integration';

import { type IGameRepository } from '../../../game/application/boundaries/game-repository.interface';
import { type IGameSessionRepository } from '../../../game/application/boundaries/game-session-repository.interface';
import { type IMerchantRepository } from '../../../merchant/application/boundaries/merchant-repository.interface';
import { type ITransactionRepository } from '../../../transaction/application/boundaries/transaction-repository.interface';
import { IDbContext } from '../../application/db-context.interface';
import { DbContextToken } from '../../di-tokens';
import { DatabaseClient } from './db-client';
import { TransactionContext } from './transaction-context';

@Injectable({ scope: Scope.REQUEST })
export class DbContext implements IDbContext {
  private readonly _logger = new Logger(DbContext.name);
  private _transactionResolver: ((value: any) => void) | null = null;
  private _transactionRejector: ((reason: any) => void) | null = null;

  constructor(
    private readonly _client: DatabaseClient,
    private readonly _transactionContext: TransactionContext,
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

  get transactionClient(): Prisma.TransactionClient | null {
    return this._transactionContext.transactionClient;
  }

  async startTransaction(): Promise<void> {
    if (this._transactionContext.isInTransaction) {
      this._logger.warn('Transaction already started');
      return;
    }

    this._logger.debug('Starting transaction');

    const transactionPromise = new Promise<any>((resolve, reject) => {
      this._transactionResolver = resolve;
      this._transactionRejector = reject;
    });

    this._client
      .$transaction(
        async (tx) => {
          this._transactionContext.transactionClient = tx;
          this._logger.debug('Transaction client initialized');

          return await transactionPromise;
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
          timeout: 10_000,
          maxWait: 5_000,
        },
      )
      .then(() => {
        this._logger.debug('Transaction completed successfully');
      })
      .catch((error) => {
        this._logger.error('Transaction failed', error);
      })
      .finally(() => {
        this._transactionContext.transactionClient = null;
        this._transactionResolver = null;
        this._transactionRejector = null;
      });

    await new Promise((resolve) => setTimeout(resolve, 10));

    if (!this._transactionContext.isInTransaction) {
      throw new Error('Failed to initialize transaction client');
    }
  }

  async commitTransaction(): Promise<void> {
    if (!this._transactionContext.isInTransaction) {
      this._logger.warn('No active transaction to commit');
      return;
    }

    this._logger.debug('Committing transaction');

    if (this._transactionResolver) {
      this._transactionResolver(undefined);
    }

    await new Promise((resolve) => setTimeout(resolve, 10));
  }

  async rollbackTransaction(): Promise<void> {
    if (!this._transactionContext.isInTransaction) {
      this._logger.warn('No active transaction to rollback');
      return;
    }

    this._logger.debug('Rolling back transaction');

    if (this._transactionRejector) {
      this._transactionRejector(new Error('Transaction rolled back'));
    }

    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
