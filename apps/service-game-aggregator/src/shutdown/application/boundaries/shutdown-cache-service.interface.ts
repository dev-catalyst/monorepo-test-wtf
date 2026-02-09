import { ShutdownCheckResult } from '../../domain/dtos/shutdown-check-result.dto';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

export interface IShutdownCacheService {
  setShutdown(state: ShutdownState): Promise<void>;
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
