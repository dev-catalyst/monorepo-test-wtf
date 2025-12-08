import { Prisma } from '@wtfstudios/db-client-integration';

import { IGameRepository } from '../../game/application/boundaries/game-repository.interface';
import { IGameSessionRepository } from '../../game/application/boundaries/game-session-repository.interface';
import { IMerchantRepository } from '../../merchant/application/boundaries/merchant-repository.interface';
import { ITransactionRepository } from '../../transaction/application/boundaries/transaction-repository.interface';

export interface IDbContext {
  get gameRepository(): IGameRepository;

  get gameSessionRepository(): IGameSessionRepository;

  get merchantRepository(): IMerchantRepository;

  get transactionRepository(): ITransactionRepository;

  get transactionClient(): Prisma.TransactionClient | null;

  startTransaction(): Promise<void>;

  commitTransaction(): Promise<void>;

  rollbackTransaction(): Promise<void>;
}
