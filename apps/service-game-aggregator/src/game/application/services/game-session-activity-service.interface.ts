import { GameSessionActivityType } from '../../domain/enums/game-session-activity.enum';

export interface IGameSessionActivityService {
  logActivity(
    sessionId: string,
    activity: GameSessionActivityType,
    details?: Record<string, unknown>,
  ): Promise<void>;
}
