import { Global, Module } from '@nestjs/common';

import { ApiKeyRepository } from '../../../api-key/infrastructure/persistence/api-key.repository';
import { AuditLogRepository } from '../../../audit/infrastructure/persistence/audit-log.repository';
import { GameSessionActivityRepository } from '../../../game/infrastructure/persistence/game-session-activity.repository';
import { GameSessionRepository } from '../../../game/infrastructure/persistence/game-session.repository';
import { GameRepository } from '../../../game/infrastructure/persistence/game.repository';
import { MerchantGameRepository } from '../../../merchant-game/infrastructure/persistance/merchant-game.repository';
import { MerchantRepository } from '../../../merchant/infrastructure/persistance/merchant.repository';
import { ShutdownAffectedTransactionRepository } from '../../../shutdown/infrastructure/persistence/shutdown-affected-transaction.repository';
import { ShutdownAuditRepository } from '../../../shutdown/infrastructure/persistence/shutdown-audit.repository';
import { ShutdownRepository } from '../../../shutdown/infrastructure/persistence/shutdown.repository';
import { TransactionRepository } from '../../../transaction/infrastructure/persistence/transaction.repository';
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
      provide: DbContextToken.GAME_REPOSITORY,
      useClass: GameRepository,
    },
    {
      provide: DbContextToken.GAME_SESSION_REPOSITORY,
      useClass: GameSessionRepository,
    },
    {
      provide: DbContextToken.GAME_SESSION_ACTIVITY_REPOSITORY,
      useClass: GameSessionActivityRepository,
    },
    {
      provide: DbContextToken.MERCHANT_REPOSITORY,
      useClass: MerchantRepository,
    },
    {
      provide: DbContextToken.MERCHANT_GAME_CONFIG_REPOSITORY,
      useClass: MerchantGameRepository,
    },
    {
      provide: DbContextToken.TRANSACTION_REPOSITORY,
      useClass: TransactionRepository,
    },
    {
      provide: DbContextToken.SHUTDOWN_REPOSITORY,
      useClass: ShutdownRepository,
    },
    {
      provide: DbContextToken.SHUTDOWN_AUDIT_REPOSITORY,
      useClass: ShutdownAuditRepository,
    },
    {
      provide: DbContextToken.SHUTDOWN_AFFECTED_TX_REPOSITORY,
      useClass: ShutdownAffectedTransactionRepository,
    },
    {
      provide: DbContextToken.AUDIT_LOG_REPOSITORY,
      useClass: AuditLogRepository,
    },
    {
      provide: DbContextToken.API_KEY_REPOSITORY,
      useClass: ApiKeyRepository,
    },
  ],
  exports: [
    DatabaseClient,
    TransactionContext,
    {
      provide: DIToken.DB_CONTEXT,
      useClass: DbContext,
    },
    {
      provide: DbContextToken.API_KEY_REPOSITORY,
      useClass: ApiKeyRepository,
    },
  ],
})
export class DatabaseClientModule {}
