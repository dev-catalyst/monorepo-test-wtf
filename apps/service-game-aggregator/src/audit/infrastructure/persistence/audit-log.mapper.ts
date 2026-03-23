import {
  AuditLog as AuditLogEntity,
  Prisma,
} from '@wtfstudios/db-client-aggregator';

import { AuditLog } from '../../domain/entities/audit-log.entity';

import AuditLogsCreateInput = Prisma.AuditLogCreateInput;

export class AuditLogMapper {
  static toDto(entity: AuditLogEntity): AuditLog {
    return new AuditLog({
      id: entity.id,
      timestamp: entity.timestamp,
      service: entity.service,
      action: entity.action,
      actorType: entity.actor_type,
      actorId: entity.actor_id,
      resourceType: entity.resource_type,
      resourceId: entity.resource_id,
      merchantId: entity.merchant_id ?? undefined,
      sessionId: entity.session_id ?? undefined,
      beforeState:
        (entity.before_state as Record<string, unknown>) ?? undefined,
      afterState: (entity.after_state as Record<string, unknown>) ?? undefined,
      metadata: (entity.metadata as Record<string, unknown>) ?? undefined,
      ipAddress: entity.ip_address ?? undefined,
      requestId: entity.request_id ?? undefined,
      durationMs: entity.duration_ms ?? undefined,
      status: entity.status,
      errorCode: entity.error_code ?? undefined,
      errorMessage: entity.error_message ?? undefined,
    });
  }

  static toCreateEntity(dto: AuditLog): AuditLogsCreateInput {
    return {
      service: dto.service,
      action: dto.action,
      actor_type: dto.actorType,
      actor_id: dto.actorId,
      resource_type: dto.resourceType,
      resource_id: dto.resourceId,
      merchant_id: dto.merchantId,
      session_id: dto.sessionId,
      before_state: dto.beforeState as Prisma.InputJsonValue,
      after_state: dto.afterState as Prisma.InputJsonValue,
      metadata: dto.metadata as Prisma.InputJsonValue,
      ip_address: dto.ipAddress,
      request_id: dto.requestId,
      duration_ms: dto.durationMs,
      status: dto.status,
      error_code: dto.errorCode,
      error_message: dto.errorMessage,
    };
  }
}
