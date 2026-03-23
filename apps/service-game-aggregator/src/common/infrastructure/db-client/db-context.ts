import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import { Prisma } from '@wtfstudios/db-client-aggregator';

import { type IAuditLogRepository } from '../../../audit/application/boundaries/audit-log-repository.interface';
import { type IGameRepository } from '../../../game/application/boundaries/game-repository.interface';
import { type IGameSessionActivityRepository } from '../../../game/application/boundaries/game-session-activity-repository.interface';
import { type IGameSessionRepository } from '../../../game/application/boundaries/game-session-repository.interface';
import { type IMerchantGameRepository } from '../../../merchant-game/application/boundaries/merchant-game-repository.interface';
import { type IMerchantRepository } from '../../../merchant/application/boundaries/merchant-repository.interface';
import { type IShutdownAffectedTransactionRepository } from '../../../shutdown/application/boundaries/shutdown-affected-transaction-repository.interface';
import { type IShutdownAuditRepository } from '../../../shutdown/application/boundaries/shutdown-audit-repository.interface';
import { type IShutdownRepository } from '../../../shutdown/application/boundaries/shutdown-repository.interface';
import { type ITransactionRepository } from '../../../transaction/application/boundaries/transaction-repository.interface';
import { IDbContext } from '../../application/db-context.interface';
import { DbContextToken } from '../../di-tokens';
import { DatabaseClient } from './db-client';
import { TransactionContext } from './transaction-context';

@Injectable({ scope: Scope.REQUEST })
export class DbContext implements IDbContext {
  private readonly _logger = new Logger(DbContext.name);
  private _transactionResolver: ((value: unknown) => void) | null = null;
  private _transactionReject: ((reason: unknown) => void) | null = null;

  constructor(
    private readonly _client: DatabaseClient,
    private readonly _transactionContext: TransactionContext,
    @Inject(DbContextToken.GAME_REPOSITORY)
    private readonly _gameRepository: IGameRepository,
    @Inject(DbContextToken.GAME_SESSION_REPOSITORY)
    private readonly _gameSessionRepository: IGameSessionRepository,
    @Inject(DbContextToken.GAME_SESSION_ACTIVITY_REPOSITORY)
    private readonly _sessionActivityRepository: IGameSessionActivityRepository,
    @Inject(DbContextToken.MERCHANT_REPOSITORY)
    private readonly _merchantRepository: IMerchantRepository,
    @Inject(DbContextToken.MERCHANT_GAME_CONFIG_REPOSITORY)
    private readonly _merchantGameRepository: IMerchantGameRepository,
    @Inject(DbContextToken.TRANSACTION_REPOSITORY)
    private readonly _transactionRepository: ITransactionRepository,
    @Inject(DbContextToken.SHUTDOWN_REPOSITORY)
    private readonly _shutdownRepository: IShutdownRepository,
    @Inject(DbContextToken.SHUTDOWN_AUDIT_REPOSITORY)
    private readonly _shutdownAuditRepository: IShutdownAuditRepository,
    @Inject(DbContextToken.SHUTDOWN_AFFECTED_TX_REPOSITORY)
    private readonly _shutdownAffectedTxRepository: IShutdownAffectedTransactionRepository,
    @Inject(DbContextToken.AUDIT_LOG_REPOSITORY)
    private readonly _auditLogRepository: IAuditLogRepository,
  ) {}

  get gameRepository(): IGameRepository {
    return this._gameRepository;
  }

  get gameSessionRepository(): IGameSessionRepository {
    return this._gameSessionRepository;
  }

  get gameSessionActivityRepository(): IGameSessionActivityRepository {
    return this._sessionActivityRepository;
  }

  get merchantRepository(): IMerchantRepository {
    return this._merchantRepository;
  }

  get merchantGameRepository(): IMerchantGameRepository {
    return this._merchantGameRepository;
  }
  get transactionRepository(): ITransactionRepository {
    return this._transactionRepository;
  }

  get shutdownRepository(): IShutdownRepository {
    return this._shutdownRepository;
  }

  get shutdownAuditRepository(): IShutdownAuditRepository {
    return this._shutdownAuditRepository;
  }

  get shutdownAffectedTxRepository(): IShutdownAffectedTransactionRepository {
    return this._shutdownAffectedTxRepository;
  }

  get auditLogRepository(): IAuditLogRepository {
    return this._auditLogRepository;
  }

  get transactionClient(): Prisma.TransactionClient | null {
    return this._transactionContext.transactionClient;
  }

  async startTransaction(): Promise<void> {
    if (this._transactionContext.isInTransaction) {
      this._logger.warn('Transaction; Already Started');
      return;
    }

    const transactionPromise = new Promise<unknown>((resolve, reject) => {
      this._transactionResolver = resolve;
      this._transactionReject = reject;
    });

    let transactionStarted = false;
    const transactionInitPromise = new Promise<void>((resolve) => {
      this._client
        .$transaction(
          async (tx) => {
            this._transactionContext.transactionClient = tx;
            transactionStarted = true;
            resolve();

            return await transactionPromise;
          },
          {
            isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
            timeout: 10_000,
            maxWait: 5_000,
          },
        )
        .catch((error) => {
          this._logger.error(`Transaction; ${error.message}`);
        })
        .finally(() => {
          this._transactionContext.transactionClient = null;
          this._transactionResolver = null;
          this._transactionReject = null;
        });
    });

    await transactionInitPromise;

    if (!transactionStarted || !this._transactionContext.isInTransaction) {
      throw new Error('Failed to initialize the Client');
    }
  }

  async commitTransaction(): Promise<void> {
    if (!this._transactionContext.isInTransaction) {
      this._logger.warn('Transaction; No Active Transaction to Commit');
      return;
    }

    if (this._transactionResolver) {
      this._transactionResolver(undefined);
    }

    await new Promise((resolve) => setTimeout(resolve, 10));
  }

  async rollbackTransaction(): Promise<void> {
    if (!this._transactionContext.isInTransaction) {
      this._logger.warn(
        'Transaction; Rollback requested without Active Transaction',
      );
      return;
    }

    this._logger.debug('Transaction; Rollback Action Requested');

    if (this._transactionReject) {
      this._transactionReject(new Error('Rollback Completed'));
    }

    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
