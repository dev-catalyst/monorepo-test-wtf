import { Injectable, Scope } from '@nestjs/common';

import { type AuditLogEntry } from '@wtfstudios/common';

import { Command } from '../../../common/application/command.interface';
import { AuditLog } from '../../domain/entities/audit-log.entity';

export type CreateAuditLogCommandInput = AuditLogEntry;

export interface ICreateAuditLogCommand {
  execute(input: CreateAuditLogCommandInput): Promise<void>;
}

@Injectable({ scope: Scope.REQUEST })
export class CreateAuditLogCommand
  extends Command<CreateAuditLogCommandInput, void>
  implements ICreateAuditLogCommand
{
  protected async implementation(): Promise<void> {
    const input = this._input;

    await this._dbContext.auditLogRepository.create(
      new AuditLog({
        service: input.service,
        action: input.action,
        actorType: input.actorType,
        actorId: input.actorId,
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        merchantId: input.merchantId,
        sessionId: input.sessionId,
        beforeState: input.beforeState,
        afterState: input.afterState,
        metadata: input.metadata,
        ipAddress: input.ipAddress,
        requestId: input.requestId,
        durationMs: input.durationMs,
        status: input.status,
        errorCode: input.errorCode,
        errorMessage: input.errorMessage,
      }),
    );
  }
}
