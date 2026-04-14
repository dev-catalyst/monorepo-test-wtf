import * as Sentry from '@sentry/nestjs';

import {
  ActorType,
  AuditAction,
  AuditStatus,
  ResourceType,
} from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import type { ICreateAuditLogCommand } from '../../application/commands/create-audit-log.command';
import { AuditControllerKafka } from './audit.controller.kafka';

jest.mock('@sentry/nestjs', () => ({
  captureException: jest.fn(),
}));

describe('AuditControllerKafka', () => {
  let controller: AuditControllerKafka;
  let mockCreateAuditLogCommand: jest.Mocked<ICreateAuditLogCommand>;

  beforeEach(() => {
    jest.clearAllMocks();
    mockCreateAuditLogCommand = {
      execute: jest.fn().mockResolvedValue(undefined),
    };

    controller = new AuditControllerKafka(mockCreateAuditLogCommand);
  });

  describe('handleAuditLogCreated', () => {
    it('delegates payload to CreateAuditLogCommand', async () => {
      const payload = {
        service: 'game-aggregator',
        action: AuditAction.BET_PLACED,
        actorType: ActorType.PLAYER,
        actorId: 'player-1',
        resourceType: ResourceType.TRANSACTION,
        resourceId: 'tx-123',
        status: AuditStatus.SUCCESS,
      };

      await controller.handleAuditLogCreated(payload);

      expect(mockCreateAuditLogCommand.execute).toHaveBeenCalledWith(payload);
    });

    it('passes all fields including optional ones', async () => {
      const payload = {
        service: 'game-aggregator',
        action: AuditAction.SESSION_CREATED,
        actorType: ActorType.MERCHANT,
        actorId: 'merchant-1',
        resourceType: ResourceType.SESSION,
        resourceId: 'session-1',
        merchantId: 'merchant-uuid',
        sessionId: 'session-uuid',
        beforeState: { name: 'old' },
        afterState: { name: 'new' },
        metadata: { browser: 'Chrome' },
        ipAddress: '192.0.2.1',
        requestId: 'req-1',
        durationMs: 42,
        status: AuditStatus.SUCCESS,
        errorCode: undefined,
        errorMessage: undefined,
      };

      await controller.handleAuditLogCreated(payload);

      expect(mockCreateAuditLogCommand.execute).toHaveBeenCalledWith(payload);
    });

    it('captures command failures to Sentry without throwing', async () => {
      const error = new Error('DB connection lost');
      mockCreateAuditLogCommand.execute.mockRejectedValue(error);

      await expect(
        controller.handleAuditLogCreated({
          service: 'game-aggregator',
          action: AuditAction.BET_PLACED,
          actorType: ActorType.PLAYER,
          actorId: 'player-1',
          resourceType: ResourceType.TRANSACTION,
          resourceId: 'tx-1',
          status: AuditStatus.SUCCESS,
        }),
      ).resolves.toBeUndefined();

      expect(Sentry.captureException).toHaveBeenCalledTimes(1);
      expect(Sentry.captureException).toHaveBeenCalledWith(error, {
        tags: { handler: EventType.AUDIT_LOG_REQUEST },
      });
    });
  });
});
