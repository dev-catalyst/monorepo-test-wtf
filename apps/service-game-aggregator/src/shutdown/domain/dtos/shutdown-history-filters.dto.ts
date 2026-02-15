import { ShutdownLevel } from '@wtfstudios/common';

export interface ShutdownHistoryFilters {
  level?: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  isActive?: boolean;
  startDate?: Date;
  endDate?: Date;
}
