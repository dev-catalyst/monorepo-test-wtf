import { ShutdownHistoryFilters } from '../../domain/dtos/shutdown-history-filters.dto';
import { Shutdown } from '../../domain/entities/shutdown.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

export interface IShutdownRepository {
  create(args: Shutdown): Promise<Shutdown>;
  findActive(
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
  ): Promise<Shutdown | null>;
  findAllActive(): Promise<Shutdown[]>;
  lift(id: string): Promise<Shutdown>;
  findHistory(filters: ShutdownHistoryFilters): Promise<Shutdown[]>;
}
