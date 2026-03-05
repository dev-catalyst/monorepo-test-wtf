import { ShutdownLevel } from '@wtfstudios/common';

import { ShutdownHistoryFilters } from '../../domain/dtos/shutdown-history-filters.dto';
import { Shutdown } from '../../domain/entities/shutdown.entity';

export interface IShutdownRepository {
  create(args: Shutdown): Promise<Shutdown>;
  findById(shutdownId: string): Promise<Shutdown | null>;
  findActive(
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
  ): Promise<Shutdown | null>;
  findAllActive(): Promise<Shutdown[]>;
  lift(id: string): Promise<Shutdown>;
  findHistory(filters: ShutdownHistoryFilters): Promise<Shutdown[]>;
}
