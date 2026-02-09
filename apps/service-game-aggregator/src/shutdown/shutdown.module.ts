import { Module } from '@nestjs/common';

import { DbContextToken } from '../common/di-tokens';
import { ShutdownCacheService } from './application/services/shutdown-cache.service';
import { ShutdownRepository } from './infrastructure/persistence/shutdown.repository';

@Module({
  imports: [],
  providers: [
    ShutdownCacheService,
    {
      provide: DbContextToken.SHUTDOWN_REPOSITORY,
      useClass: ShutdownRepository,
    },
  ],
  exports: [ShutdownCacheService, DbContextToken.SHUTDOWN_REPOSITORY],
})
export class ShutdownModule {}
