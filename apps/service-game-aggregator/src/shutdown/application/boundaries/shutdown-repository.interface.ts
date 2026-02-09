import { CreateShutdownDto } from '../../domain/dtos/create-shutdown.dto';
import { ShutdownHistoryFilters } from '../../domain/dtos/shutdown-history-filters.dto';
import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

export interface IShutdownRepository {
  create(data: CreateShutdownDto): Promise<ShutdownState>;
  findActive(
    level: ShutdownLevel,
    gameId?: string,
    merchantId?: string,
  ): Promise<ShutdownState | null>;
  findAllActive(): Promise<ShutdownState[]>;
  lift(id: string, liftedBy: string): Promise<ShutdownState>;
  findHistory(filters: ShutdownHistoryFilters): Promise<ShutdownState[]>;
}
