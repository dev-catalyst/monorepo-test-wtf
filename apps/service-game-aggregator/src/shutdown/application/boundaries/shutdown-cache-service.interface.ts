import { ShutdownLevel } from '@wtfstudios/common';

import { ShutdownCheckResult } from '../../domain/dtos/shutdown-check-result.dto';
import { Shutdown } from '../../domain/entities/shutdown.entity';

export interface IShutdownCacheService {
  setShutdown(state: Shutdown): Promise<void>;
  clearShutdown(
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
  ): Promise<void>;
  isShutdown(
    gameId?: string,
    merchantId?: string,
  ): Promise<ShutdownCheckResult>;
  syncFromDatabase(): Promise<void>;
}
