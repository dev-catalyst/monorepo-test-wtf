import { ShutdownLevel } from '../enums/shutdown-level.enum';

export interface ShutdownHistoryFilters {
  level?: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  isActive?: boolean;
  startDate?: Date;
  endDate?: Date;
}
