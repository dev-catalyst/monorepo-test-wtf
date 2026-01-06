import { Global, Module } from '@nestjs/common';

import { GameRoundRepository } from '../../../game-round/infrastructure/persistance/game-round.repository';
import { DIToken, DbContextToken } from '../../di-tokens';
import { DatabaseClient } from './db-client.js';
import { DbContext } from './db-context';
import { TransactionContext } from './transaction-context';

@Global()
@Module({
  controllers: [],
  providers: [
    DatabaseClient,
    TransactionContext,
    {
      provide: DIToken.DB_CONTEXT,
      useClass: DbContext,
    },
    {
      provide: DbContextToken.GAME_ROUND_REPOSITORY,
      useClass: GameRoundRepository,
    },
  ],
  exports: [
    DatabaseClient,
    TransactionContext,
    {
      provide: DIToken.DB_CONTEXT,
      useClass: DbContext,
    },
  ],
})
export class DatabaseClientModule {}
