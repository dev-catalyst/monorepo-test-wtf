import {
  GameSeed as GameSeedEntity,
  Prisma,
} from '@wtfstudios/db-client-game-gateway';

import { GameSeed } from '../../domain/entities/game-seed.entity';

import GameSeedCreateInput = Prisma.GameSeedCreateInput;

export class GameSeedMapper {
  static toDto(entity: GameSeedEntity): GameSeed {
    const {
      id,
      player_id,
      merchant_id,
      server_seed,
      server_seed_hash,
      client_seed,
      nonce,
      is_active,
      revealed_at,
      created_at,
    } = entity;

    return new GameSeed({
      id,
      playerId: player_id,
      merchantId: merchant_id,
      serverSeed: server_seed,
      serverSeedHash: server_seed_hash,
      clientSeed: client_seed,
      nonce,
      isActive: is_active,
      revealedAt: revealed_at,
      createdAt: created_at,
    });
  }

  static toCreateEntity(dto: GameSeed): GameSeedCreateInput {
    return {
      ...(dto.id && { id: dto.id }),
      player_id: dto.playerId,
      merchant_id: dto.merchantId,
      server_seed: dto.serverSeed,
      server_seed_hash: dto.serverSeedHash,
      client_seed: dto.clientSeed,
      nonce: dto.nonce,
      is_active: dto.isActive,
    };
  }
}
