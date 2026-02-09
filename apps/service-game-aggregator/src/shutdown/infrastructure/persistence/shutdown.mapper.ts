import { shutdown_states } from '@wtfstudios/db-client-aggregator';

import { ShutdownState } from '../../domain/entities/shutdown-state.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

export class ShutdownMapper {
  static toDto(prismaShutdown: shutdown_states): ShutdownState {
    return new ShutdownState({
      id: prismaShutdown.id,
      level: prismaShutdown.level as ShutdownLevel,
      gameId: prismaShutdown.game_id || undefined,
      merchantId: prismaShutdown.merchant_id || undefined,
      isActive: prismaShutdown.is_active,
      reason: prismaShutdown.reason,
      initiatedBy: prismaShutdown.initiated_by,
      initiatedAt: prismaShutdown.initiated_at,
      liftedAt: prismaShutdown.lifted_at || undefined,
      liftedBy: prismaShutdown.lifted_by || undefined,
      metadata: prismaShutdown.metadata
        ? (prismaShutdown.metadata as Record<string, unknown>)
        : undefined,
    });
  }
}
