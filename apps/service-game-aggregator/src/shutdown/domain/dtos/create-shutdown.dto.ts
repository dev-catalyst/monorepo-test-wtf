import { ShutdownLevel } from '../enums/shutdown-level.enum';

export interface CreateShutdownDto {
  level: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  reason: string;
  initiatedBy: string;
  metadata?: Record<string, unknown>;
}
