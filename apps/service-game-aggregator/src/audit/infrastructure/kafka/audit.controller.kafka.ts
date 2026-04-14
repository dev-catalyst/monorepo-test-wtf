import { Controller, Inject, Logger } from '@nestjs/common';
import { EventPattern } from '@nestjs/microservices';

import * as Sentry from '@sentry/nestjs';

import { MessageQueuePayload } from '@wtfstudios/common';

import { CommandToken } from '../../../common/di-tokens';
import { EventType } from '../../../common/domain/event.interface';
import type { ICreateAuditLogCommand } from '../../application/commands/create-audit-log.command';
import type { AuditLogCreatedPayload } from '../../domain/events/audit-log-created.event';

@Controller()
export class AuditControllerKafka {
  private readonly _logger = new Logger(AuditControllerKafka.name);

  constructor(
    @Inject(CommandToken.CREATE_AUDIT_LOG)
    private readonly _createAuditLogCommand: ICreateAuditLogCommand,
  ) {}

  @EventPattern(EventType.AUDIT_LOG_REQUEST)
  async handleAuditLogCreated(
    @MessageQueuePayload() payload: AuditLogCreatedPayload,
  ): Promise<void> {
    try {
      await this._createAuditLogCommand.execute(payload);
    } catch (error) {
      this._logger.error(
        `Failed to persist audit log: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error.stack : undefined,
      );
      Sentry.captureException(error, {
        tags: { handler: EventType.AUDIT_LOG_REQUEST },
      });
    }
  }
}
