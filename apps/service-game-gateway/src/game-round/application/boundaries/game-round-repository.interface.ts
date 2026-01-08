import { GameRound } from '../../domain/entities/game-round.entity';

export interface IGameRoundRepository {
  create(args: GameRound): Promise<GameRound>;
  get(args: Partial<GameRound>): Promise<GameRound | null>;
  getLatest(args: Partial<GameRound>): Promise<GameRound | null>;
  update(args: Partial<GameRound>): Promise<GameRound>;
}
