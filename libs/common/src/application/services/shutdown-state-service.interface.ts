import { ShutdownLevel } from '../../domain';

export interface ShutdownCheckResult {
  isShutdown: boolean;
  level?: ShutdownLevel;
  reason?: string;
}

export interface ShutdownState {
  level: ShutdownLevel;
  gameId?: string;
  merchantId?: string;
  isActive: boolean;
  reason: string;
}

export interface IShutdownStateService {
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
  isSystemShutdown(): Promise<ShutdownCheckResult>;
}
