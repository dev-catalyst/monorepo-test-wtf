import { Inject, Injectable, Logger, Scope } from '@nestjs/common';

import { Prisma } from '@wtfstudios/db-client-league-management';

import { type IGameRoundRepository } from '../../../game-round/application/boundaries/game-round-repository.interface';
import { type IJackpotPoolRepository } from '../../../jackpot-pool/application/boundaries/jackpot-pool-repository.interface';
import { type ILiveLeagueRoundRepository } from '../../../live-league-round/application/boundaries/live-league-round-repository.interface';
import { type IPrizePoolRepository } from '../../../prize-pool/application/boundaries/prize-pool-repository.interface';
import { type IRaffleTicketRepository } from '../../../raffle/application/boundaries/raffle-ticket-repository.interface';
import { IDbContext } from '../../application/db-context.interface';
import { DbContextToken } from '../../di-tokens';
import { DatabaseClient } from './db-client';
import { TransactionContext } from './transaction-context';

@Injectable({ scope: Scope.REQUEST })
export class DbContext implements IDbContext {
  private readonly _logger = new Logger(DbContext.name);
  private _transactionResolver: ((value: any) => void) | null = null;
  private _transactionReject: ((reason: unknown) => void) | null = null;

  constructor(
    private readonly _client: DatabaseClient,
    private readonly _transactionContext: TransactionContext,
    @Inject(DbContextToken.GAME_ROUND_REPOSITORY)
    private readonly _gameRoundRepository: IGameRoundRepository,
    @Inject(DbContextToken.PRIZE_POOL_REPOSITORY)
    private readonly _prizePoolRepository: IPrizePoolRepository,
    @Inject(DbContextToken.JACKPOT_POOL_REPOSITORY)
    private readonly _jackpotPoolRepository: IJackpotPoolRepository,
    @Inject(DbContextToken.LIVE_LEAGUE_ROUND_REPOSITORY)
    private readonly _liveleagueRoundRepository: ILiveLeagueRoundRepository,
    @Inject(DbContextToken.RAFFLE_REPOSITORY)
    private readonly _raffleRepository: IRaffleTicketRepository,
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

  get liveLeagueRoundRepository(): ILiveLeagueRoundRepository {
    return this._liveleagueRoundRepository;
  }

  get raffleRepository(): IRaffleTicketRepository {
    return this._raffleRepository;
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
            isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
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
