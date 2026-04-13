import { GameSeed } from '../../domain/entities/game-seed.entity';

export interface IGameSeedRepository {
  create(args: GameSeed): Promise<GameSeed>;
  findById(id: string): Promise<GameSeed | null>;
  findActiveSeed(
    playerId: string,
    merchantId?: string | null,
  ): Promise<GameSeed | null>;
  updateClientSeed(id: string, clientSeed: string): Promise<GameSeed>;
  incrementNonce(id: string, count?: number): Promise<GameSeed>;
  deactivateAndReveal(id: string): Promise<GameSeed>;
}
