import { GameSession } from '../../domain/entities/game-session.entity';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';

export interface IGameSessionRepository {
  get(args: Partial<GameSession>): Promise<GameSession | null>;
  create(args: GameSession): Promise<GameSession>;
  updateStatus(
    gameSessionId: string,
    status: GameSessionStatus,
  ): Promise<GameSession>;
  updateStatusIfNot(
    gameSessionId: string,
    newStatus: GameSessionStatus,
  ): Promise<GameSession | null>;
}
