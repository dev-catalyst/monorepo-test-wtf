import { GameSession } from '../../domain/entities/game-session.entity';
import { GameSessionStatus } from '../../domain/enums/game-session.enum';

export interface IGameSessionRepository {
  get(args: Partial<GameSession>): Promise<GameSession | null>;
  findByIds(gameSessionIds: string[]): Promise<GameSession[]>;
  findByMerchantId(merchantId: string): Promise<GameSession[]>;
  create(args: GameSession): Promise<GameSession>;
  countActiveSessions(playerId: string, merchantId: string): Promise<number>;
  closeAllPlayerSessions(playerId: string, merchantId: string): Promise<number>;
  updateStatus(
    gameSessionId: string,
    status: GameSessionStatus,
  ): Promise<GameSession>;
  updateStatusIfNot(
    gameSessionId: string,
    newStatus: GameSessionStatus,
  ): Promise<GameSession | null>;
}
