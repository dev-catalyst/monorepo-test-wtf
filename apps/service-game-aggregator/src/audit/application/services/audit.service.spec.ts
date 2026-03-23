import { ConfigService } from '@nestjs/config';

import {
  ActorType,
  AuditAction,
  type AuditLogEntry,
  AuditStatus,
  Event,
  ResourceType,
  SecurityService,
} from '@wtfstudios/common';

import { AuditLog } from '../../domain/entities/audit-log.entity';
import { AuditService } from './audit.service';

describe('AuditService', () => {
  let service: AuditService;
  let mockSecurityService: jest.Mocked<SecurityService>;
  let mockConfigService: jest.Mocked<ConfigService>;
  let mockDbContext: any;

  beforeEach(() => {
    mockSecurityService = {
      encrypt: jest.fn((val: string) => `encrypted_${val}`),
      decrypt: jest.fn(),
    } as any;

    mockConfigService = {
      get: jest.fn().mockReturnValue('true'),
    } as any;

    mockDbContext = {
      auditLogRepository: {
        create: jest.fn().mockResolvedValue(
          new AuditLog({
            id: 'audit-1',
            service: 'game-aggregator',
            action: 'BET_PLACED',
            actorType: 'PLAYER',
            actorId: 'player-1',
            resourceType: 'TRANSACTION',
            resourceId: 'tx-123',
            status: 'SUCCESS',
          }),
        ),
      },
    };

    service = new AuditService(mockSecurityService, mockConfigService);
  });

  describe('log', () => {
    it('persists an audit entry as AuditLog domain entity', async () => {
      const entry: AuditLogEntry = {
        service: 'game-aggregator',
        action: AuditAction.BET_PLACED,
        actorType: ActorType.PLAYER,
        actorId: 'player-1',
        resourceType: ResourceType.TRANSACTION,
        resourceId: 'tx-123',
        status: AuditStatus.SUCCESS,
      };

      await service.log(mockDbContext, entry);

      expect(mockDbContext.auditLogRepository.create).toHaveBeenCalledWith(
        expect.any(AuditLog),
      );
      const created = mockDbContext.auditLogRepository.create.mock
        .calls[0][0] as AuditLog;
      expect(created.service).toBe('game-aggregator');
      expect(created.action).toBe('BET_PLACED');
      expect(created.actorType).toBe('PLAYER');
      expect(created.actorId).toBe('player-1');
      expect(created.resourceType).toBe('TRANSACTION');
      expect(created.resourceId).toBe('tx-123');
      expect(created.status).toBe('SUCCESS');
    });

    it('persists optional fields when provided', async () => {
      const entry: AuditLogEntry = {
        service: 'game-aggregator',
        action: AuditAction.SESSION_CREATED,
        actorType: ActorType.MERCHANT,
        actorId: 'merchant-1',
        resourceType: ResourceType.SESSION,
        resourceId: 'session-123',
        merchantId: 'merchant-uuid',
        sessionId: 'session-uuid',
        ipAddress: '192.0.2.1',
        durationMs: 42,
        status: AuditStatus.SUCCESS,
        metadata: { browser: 'Chrome' },
      };

      await service.log(mockDbContext, entry);

      const created = mockDbContext.auditLogRepository.create.mock
        .calls[0][0] as AuditLog;
      expect(created.merchantId).toBe('merchant-uuid');
      expect(created.sessionId).toBe('session-uuid');
      expect(created.ipAddress).toBe('192.0.2.1');
      expect(created.durationMs).toBe(42);
      expect(created.metadata).toEqual({ browser: 'Chrome' });
    });

    it('persists failure entries with error details', async () => {
      const entry: AuditLogEntry = {
        service: 'game-aggregator',
        action: AuditAction.MERCHANT_AUTH_FAILED,
        actorType: ActorType.MERCHANT,
        actorId: 'merchant-1',
        resourceType: ResourceType.MERCHANT,
        resourceId: 'merchant-1',
        status: AuditStatus.FAILURE,
        errorCode: 'AUTH_FAILED',
        errorMessage: 'Invalid credentials',
      };

      await service.log(mockDbContext, entry);

      const created = mockDbContext.auditLogRepository.create.mock
        .calls[0][0] as AuditLog;
      expect(created.status).toBe('FAILURE');
      expect(created.errorCode).toBe('AUTH_FAILED');
      expect(created.errorMessage).toBe('Invalid credentials');
    });

    it('encrypts sensitive fields in beforeState', async () => {
      const entry: AuditLogEntry = {
        service: 'game-aggregator',
        action: AuditAction.SESSION_CREATED,
        actorType: ActorType.SYSTEM,
        actorId: 'system',
        resourceType: ResourceType.MERCHANT,
        resourceId: 'merchant-1',
        status: AuditStatus.SUCCESS,
        beforeState: {
          name: 'test-merchant',
          secret_key: 'my-secret-key',
          webhook_url: 'https://example.com/hook',
        },
      };

      await service.log(mockDbContext, entry);

      expect(mockSecurityService.encrypt).toHaveBeenCalledWith('my-secret-key');
      expect(mockSecurityService.encrypt).toHaveBeenCalledWith(
        'https://example.com/hook',
      );
      const created = mockDbContext.auditLogRepository.create.mock
        .calls[0][0] as AuditLog;
      expect(created.beforeState).toEqual({
        name: 'test-merchant',
        secret_key: 'encrypted_my-secret-key', // NOSONAR
        webhook_url: 'encrypted_https://example.com/hook',
      });
    });

    it('encrypts sensitive fields in afterState', async () => {
      const entry: AuditLogEntry = {
        service: 'game-aggregator',
        action: AuditAction.SESSION_CREATED,
        actorType: ActorType.SYSTEM,
        actorId: 'system',
        resourceType: ResourceType.MERCHANT,
        resourceId: 'merchant-1',
        status: AuditStatus.SUCCESS,
        afterState: {
          password: 'test-credential', // NOSONAR
          name: 'unchanged',
        },
      };

      await service.log(mockDbContext, entry);

      expect(mockSecurityService.encrypt).toHaveBeenCalledWith(
        'test-credential',
      );
      const created = mockDbContext.auditLogRepository.create.mock
        .calls[0][0] as AuditLog;
      expect(created.afterState).toEqual({
        password: 'encrypted_test-credential', // NOSONAR
        name: 'unchanged',
      });
    });

    it('does not encrypt non-sensitive fields', async () => {
      const entry: AuditLogEntry = {
        service: 'game-aggregator',
        action: AuditAction.BET_PLACED,
        actorType: ActorType.PLAYER,
        actorId: 'player-1',
        resourceType: ResourceType.TRANSACTION,
        resourceId: 'tx-1',
        status: AuditStatus.SUCCESS,
        beforeState: { amount: '100', currency: 'USD' },
      };

      await service.log(mockDbContext, entry);

      expect(mockSecurityService.encrypt).not.toHaveBeenCalled();
    });

    it('does not throw when repository create fails', async () => {
      mockDbContext.auditLogRepository.create.mockRejectedValue(
        new Error('DB connection lost'),
      );

      const entry: AuditLogEntry = {
        service: 'game-aggregator',
        action: AuditAction.BET_PLACED,
        actorType: ActorType.PLAYER,
        actorId: 'player-1',
        resourceType: ResourceType.TRANSACTION,
        resourceId: 'tx-1',
        status: AuditStatus.SUCCESS,
      };

      await expect(service.log(mockDbContext, entry)).resolves.toBeUndefined();
    });
  });

  describe('logAsync', () => {
    it('registers an event without dispatching', () => {
      const entry: AuditLogEntry = {
        service: 'game-aggregator',
        action: AuditAction.BET_PLACED,
        actorType: ActorType.PLAYER,
        actorId: 'player-1',
        resourceType: ResourceType.TRANSACTION,
        resourceId: 'tx-123',
        status: AuditStatus.SUCCESS,
      };

      const mockEventDispatcher = {
        register: jest.fn(),
        dispatchEvents: jest.fn(),
      };

      class MockEvent extends Event<string, AuditLogEntry> {
        readonly eventType = 'MOCK_EVENT';
      }

      service.logAsync(entry, mockEventDispatcher, MockEvent);

      expect(mockEventDispatcher.register).toHaveBeenCalledWith(
        expect.any(MockEvent),
      );
      expect(mockEventDispatcher.dispatchEvents).not.toHaveBeenCalled();
    });

    it('sanitizes sensitive fields before dispatching', () => {
      const entry: AuditLogEntry = {
        service: 'game-aggregator',
        action: AuditAction.SESSION_CREATED,
        actorType: ActorType.SYSTEM,
        actorId: 'system',
        resourceType: ResourceType.MERCHANT,
        resourceId: 'merchant-1',
        status: AuditStatus.SUCCESS,
        beforeState: { secret_key: 'sensitive-value' },
      };

      const mockEventDispatcher = {
        register: jest.fn(),
        dispatchEvents: jest.fn(),
      };

      class MockEvent extends Event<string, AuditLogEntry> {
        readonly eventType = 'MOCK_EVENT';
      }

      service.logAsync(entry, mockEventDispatcher, MockEvent);

      const registeredEvent = mockEventDispatcher.register.mock.calls[0][0];
      expect(registeredEvent.payload.beforeState.secret_key).toBe(
        'encrypted_sensitive-value',
      );
    });
  });

  describe('isEnabled', () => {
    it('returns true by default', () => {
      mockConfigService.get.mockReturnValue('true');
      expect(service.isEnabled).toBe(true);
    });

    it('returns false when AUDIT_ENABLED is "false"', () => {
      mockConfigService.get.mockReturnValue('false');
      expect(service.isEnabled).toBe(false);
    });

    it('skips log when disabled', async () => {
      mockConfigService.get.mockReturnValue('false');

      await service.log(mockDbContext, {
        service: 'game-aggregator',
        action: AuditAction.BET_PLACED,
        actorType: ActorType.PLAYER,
        actorId: 'player-1',
        resourceType: ResourceType.TRANSACTION,
        resourceId: 'tx-1',
        status: AuditStatus.SUCCESS,
      });

      expect(mockDbContext.auditLogRepository.create).not.toHaveBeenCalled();
    });

    it('skips logAsync when disabled', () => {
      mockConfigService.get.mockReturnValue('false');

      const mockEventDispatcher = {
        register: jest.fn(),
        dispatchEvents: jest.fn(),
      };

      class MockEvent extends Event<string, AuditLogEntry> {
        readonly eventType = 'MOCK_EVENT';
      }

      service.logAsync(
        {
          service: 'game-aggregator',
          action: AuditAction.BET_PLACED,
          actorType: ActorType.PLAYER,
          actorId: 'player-1',
          resourceType: ResourceType.TRANSACTION,
          resourceId: 'tx-1',
          status: AuditStatus.SUCCESS,
        },
        mockEventDispatcher,
        MockEvent,
      );

      expect(mockEventDispatcher.register).not.toHaveBeenCalled();
    });
  });

  describe('isAsync', () => {
    it('returns true by default', () => {
      mockConfigService.get.mockReturnValue('true');
      expect(service.isAsync).toBe(true);
    });

    it('returns false when AUDIT_ASYNC is "false"', () => {
      mockConfigService.get.mockImplementation((key: string) =>
        key === 'AUDIT_ASYNC' ? 'false' : 'true',
      );
      expect(service.isAsync).toBe(false);
    });
  });
});
