import { Global, Module } from '@nestjs/common';

import { GameSessionRepository } from '../../../game/infrastructure/persistence/game-session.repository';
import { GameRepository } from '../../../game/infrastructure/persistence/game.repository';
import { MerchantRepository } from '../../../merchant/infrastructure/persistance/merchant.repository';
import { DIToken, DbContextToken } from '../../di-tokens';
import { DatabaseClient } from './db-client.js';
import { DbContext } from './db-context';

@Global()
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
    {
      provide: DbContextToken.GAME_SESSION_REPOSITORY,
      useClass: GameSessionRepository,
    },
    {
      provide: DbContextToken.MERCHANT_REPOSITORY,
      useClass: MerchantRepository,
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
