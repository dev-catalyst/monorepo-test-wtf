import {
  Prisma,
  ShutdownAuditLog as ShutdownAuditLogEntity,
} from '@wtfstudios/db-client-aggregator';

import { ShutdownAuditLog } from '../../domain/entities/shutdown-audit-log.entity';

import ShutdownAuditLogCreateInput = Prisma.ShutdownAuditLogCreateInput;

export class ShutdownAuditLogMapper {
  static toDto(entity: ShutdownAuditLogEntity): ShutdownAuditLog {
    return new ShutdownAuditLog({
      id: entity.id,
      shutdownId: entity.shutdown_id,
      action: entity.action,
      actorId: entity.actor_id ?? undefined,
      details: entity.details,
      ipAddress: entity.ip_address ?? undefined,
      createdAt: entity.created_at,
    });
  }

  static toCreateEntity(dto: ShutdownAuditLog): ShutdownAuditLogCreateInput {
    return {
      shutdown_id: dto.shutdownId,
      action: dto.action,
      actor_id: dto.actorId,
      details: dto.details as Prisma.InputJsonValue,
      ip_address: dto.ipAddress,
    };
  }
}
