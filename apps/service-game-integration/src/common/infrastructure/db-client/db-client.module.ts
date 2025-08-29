import { Module } from '@nestjs/common';

import { GameRepository } from '../../../game/infrastructure/persistence/game.repository';
import { DIToken, DbContextToken } from '../../di-tokens';
import { DatabaseClient } from './db-client.js';
import { DbContext } from './db-context';

@Module({
  controllers: [],
  providers: [
    DatabaseClient,
    {
      provide: DIToken.DB_CONTEXT,
      useClass: DbContext,
    },
    {
      provide: DbContextToken.GAME_REPOSITORY,
      useClass: GameRepository,
    },
  ],
  exports: [
    DatabaseClient,
    {
      provide: DIToken.DB_CONTEXT,
      useClass: DbContext,
    },
  ],
})
export class DatabaseClientModule {}
