import { ShutdownLevel } from '@wtfstudios/common';

export interface ShutdownCheckResult {
  isShutdown: boolean;
  level?: ShutdownLevel;
  reason?: string;
}
