import {
  ActorType,
  AuditAction,
  AuditStatus,
  ResourceType,
} from '@wtfstudios/common';

import { AuditLog } from '../../domain/entities/audit-log.entity';
import { CreateAuditLogCommand } from './create-audit-log.command';

describe('CreateAuditLogCommand', () => {
  let command: CreateAuditLogCommand;
  let mockDbContext: any;
  let mockEventDispatcher: any;

  beforeEach(() => {
    mockDbContext = {
      auditLogRepository: {
        create: jest.fn().mockResolvedValue(undefined),
      },
      transactionClient: true,
    };

    mockEventDispatcher = {
      dispatchEvents: jest.fn(),
    };

    command = new CreateAuditLogCommand();
    (command as any)._dbContext = mockDbContext;
    (command as any)._eventDispatcher = mockEventDispatcher;
  });

  it('creates an AuditLog domain entity from payload', async () => {
    const input = {
      service: 'game-aggregator',
      action: AuditAction.BET_PLACED,
      actorType: ActorType.PLAYER,
      actorId: 'player-1',
      resourceType: ResourceType.TRANSACTION,
      resourceId: 'tx-123',
      status: AuditStatus.SUCCESS,
    };

    await command.execute(input);

    expect(mockDbContext.auditLogRepository.create).toHaveBeenCalledWith(
      expect.any(AuditLog),
    );

    const entity = mockDbContext.auditLogRepository.create.mock.calls[0][0];
    expect(entity.service).toBe('game-aggregator');
    expect(entity.action).toBe(AuditAction.BET_PLACED);
    expect(entity.actorType).toBe(ActorType.PLAYER);
    expect(entity.actorId).toBe('player-1');
    expect(entity.resourceType).toBe(ResourceType.TRANSACTION);
    expect(entity.resourceId).toBe('tx-123');
    expect(entity.status).toBe(AuditStatus.SUCCESS);
  });

  it('passes all optional fields to the domain entity', async () => {
    const input = {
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
      errorCode: 'ERR_001',
      errorMessage: 'Something went wrong',
    };

    await command.execute(input);

    const entity = mockDbContext.auditLogRepository.create.mock.calls[0][0];
    expect(entity).toBeInstanceOf(AuditLog);
    expect(entity.merchantId).toBe('merchant-uuid');
    expect(entity.sessionId).toBe('session-uuid');
    expect(entity.beforeState).toEqual({ name: 'old' });
    expect(entity.afterState).toEqual({ name: 'new' });
    expect(entity.metadata).toEqual({ browser: 'Chrome' });
    expect(entity.ipAddress).toBe('192.0.2.1');
    expect(entity.requestId).toBe('req-1');
    expect(entity.durationMs).toBe(42);
    expect(entity.errorCode).toBe('ERR_001');
    expect(entity.errorMessage).toBe('Something went wrong');
  });
});
