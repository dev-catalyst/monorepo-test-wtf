import { GameRound } from '../../domain/entities/game-round.entity';
import { GameRoundStatus } from '../../domain/enums/game-round.enum';

export interface GameRoundUpdateResult {
  id: string;
  status: GameRoundStatus;
  updatedAt: Date;
}

export interface GameRoundInfo {
  id: string;
  merchantId: string;
  gameId: string;
  userId: string;
  sessionId: string;
  status: GameRoundStatus;
  betAmount: number;
  resultMeta: any;
}

export interface GameResultUpdateData {
  winLoss: number;
  jpWon: number;
  resultMeta: any;
}

export interface IGameRoundRepository {
  /**
   * Get a game round by specified arguments
   */
  get(args: Partial<GameRound>): Promise<GameRound | null>;

  /**
   * Get an active game round by specified arguments
   */
  getActive(args: Partial<GameRound>): Promise<GameRound | null>;

  /**
   * Create a new game round
   */
  create(data: GameRound): Promise<GameRound>;

  /**
   * Get last settled game result for a user
   */
  getLastGameResult<T = unknown>(
    merchantId: string,
    gameId: string,
    userId: string,
  ): Promise<T | null>;

  /**
   * Update game round status
   */
  updateStatus(
    roundId: string,
    fromStatus: GameRoundStatus,
    toStatus: GameRoundStatus,
  ): Promise<GameRoundUpdateResult>;

  /**
   * Find game round by ID
   */
  findById(roundId: string): Promise<GameRoundInfo | null>;

  /**
   * Update game round with results
   */
  updateGameResult(
    roundId: string,
    fromStatus: GameRoundStatus,
    toStatus: GameRoundStatus,
    data: GameResultUpdateData,
  ): Promise<GameRoundUpdateResult>;
}
