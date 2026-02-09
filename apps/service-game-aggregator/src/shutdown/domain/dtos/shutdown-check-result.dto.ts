import { ShutdownLevel } from '../enums/shutdown-level.enum';

export interface ShutdownCheckResult {
  isShutdown: boolean;
  level?: ShutdownLevel;
  reason?: string;
}
