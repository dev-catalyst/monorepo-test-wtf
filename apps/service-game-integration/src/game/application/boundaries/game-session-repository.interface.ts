import { GameSession } from '../../domain/entities/game-session.entity';

export interface IGameSessionRepository {
  create(args: GameSession): Promise<GameSession>;
}
