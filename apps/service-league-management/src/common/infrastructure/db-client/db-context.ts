import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import { Prisma } from '@wtfstudios/db-client-league-management';

import { type IGameRoundRepository } from '../../../game-round/application/boundaries/game-round-repository.interface';
import { type IJackpotPoolRepository } from '../../../jackpot-pool/application/boundaries/jackpot-pool-repository.interface';
import { type IPrizePoolRepository } from '../../../prize-pool/application/boundaries/prize-pool-repository.interface';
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
    @Inject(DbContextToken.GAME_ROUND_REPOSITORY)
    private readonly _gameRoundRepository: IGameRoundRepository,
    @Inject(DbContextToken.PRIZE_POOL_REPOSITORY)
    private readonly _prizePoolRepository: IPrizePoolRepository,
    @Inject(DbContextToken.JACKPOT_POOL_REPOSITORY)
    private readonly _jackpotPoolRepository: IJackpotPoolRepository,
  ) {}

  get gameRoundRepository(): IGameRoundRepository {
    return this._gameRoundRepository;
  }

  get prizePoolRepository(): IPrizePoolRepository {
    return this._prizePoolRepository;
  }

  get jackpotPoolRepository(): IJackpotPoolRepository {
    return this._jackpotPoolRepository;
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

    // Create a promise that will be resolved when commitTransaction is called
    const transactionPromise = new Promise<any>((resolve, reject) => {
      this._transactionResolver = resolve;
      this._transactionRejector = reject;
    });

    // Start the Prisma transaction in the background
    this._client
      .$transaction(
        async (tx) => {
          this._transactionContext.transactionClient = tx;
          this._logger.debug('Transaction client initialized');

          // Wait for the transaction to be committed or rolled back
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
        // Error is already handled by rollbackTransaction
      })
      .finally(() => {
        this._transactionContext.transactionClient = null;
        this._transactionResolver = null;
        this._transactionRejector = null;
      });

    // Wait a bit for the transaction client to be initialized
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
      // Resolve the transaction promise to commit
      this._transactionResolver(undefined);
    }

    // Wait a bit for the transaction to complete
    await new Promise((resolve) => setTimeout(resolve, 10));
  }

  async rollbackTransaction(): Promise<void> {
    if (!this._transactionContext.isInTransaction) {
      this._logger.warn('No active transaction to rollback');
      return;
    }

    this._logger.debug('Rolling back transaction');

    if (this._transactionRejector) {
      // Reject the transaction promise to rollback
      this._transactionRejector(new Error('Transaction rolled back'));
    }

    // Wait a bit for the transaction to rollback
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
