import { Module } from '@nestjs/common';

import { DbContextToken } from '../common/di-tokens';
import { ShutdownCacheService } from './application/services/shutdown-cache.service';
import { ShutdownService } from './application/services/shutdown.service';
import { ShutdownController } from './infrastructure/api/shutdown.controller';
import { ShutdownRepository } from './infrastructure/persistence/shutdown.repository';

@Module({
  imports: [],
  controllers: [ShutdownController],
  providers: [
    ShutdownCacheService,
    ShutdownService,
    {
      provide: DbContextToken.SHUTDOWN_REPOSITORY,
      useClass: ShutdownRepository,
    },
  ],
  exports: [
    ShutdownCacheService,
    ShutdownService,
    DbContextToken.SHUTDOWN_REPOSITORY,
  ],
})
export class ShutdownModule {}
