import {
  Prisma,
  Shutdowns as ShutdownEntity,
} from '@wtfstudios/db-client-aggregator';

import { Shutdown } from '../../domain/entities/shutdown.entity';
import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';

import ShutdownsCreateInput = Prisma.ShutdownsCreateInput;

export class ShutdownMapper {
  static toDto(entity: ShutdownEntity): Shutdown {
    const { id, level } = entity;

    return new Shutdown({
      shutdownId: id,
      level: level as ShutdownLevel,
      gameId: entity.game_id || undefined,
      merchantId: entity.merchant_id || undefined,
      isActive: entity.is_active,
      reason: entity.reason,
      // initiatedBy: entity.initiated_by,
      // initiatedAt: entity.initiated_at,
      // liftedAt: entity.lifted_at || undefined,
      // liftedBy: entity.lifted_by || undefined,
      metadata: entity.metadata
        ? (entity.metadata as Record<string, unknown>)
        : undefined,
    });
  }

  static toCreateEntity(dto: Shutdown): ShutdownsCreateInput {
    const { level, gameId, merchantId, isActive, reason, metadata } = dto;

    return {
      level,
      ...(gameId && { game_id: gameId }),
      ...(merchantId && { merchant_id: merchantId }),
      is_active: isActive,
      reason,
      ...(metadata && { metadata: metadata as Prisma.InputJsonValue }),
    };
  }
}
