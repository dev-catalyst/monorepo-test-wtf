import { GameSession } from '../../domain/entities/game-session.entity';

export interface IGameSessionRepository {
  get(args: Partial<GameSession>): Promise<GameSession | null>;
  create(args: GameSession): Promise<GameSession>;
}
