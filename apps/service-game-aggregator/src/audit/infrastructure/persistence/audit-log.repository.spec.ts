import {
  ActorType,
  AuditAction,
  AuditStatus,
  ResourceType,
} from '@wtfstudios/common';

import { AuditLog } from '../../domain/entities/audit-log.entity';
import { AuditLogRepository } from './audit-log.repository';

describe('AuditLogRepository', () => {
  let repository: AuditLogRepository;
  let mockClient: any;
  let mockTransactionContext: any;

  const fullPrismaResult = {
    id: 'audit-1',
    timestamp: new Date(),
    service: 'game-aggregator',
    action: 'BET_PLACED',
    actor_type: 'PLAYER',
    actor_id: 'player-1',
    resource_type: 'TRANSACTION',
    resource_id: 'tx-123',
    merchant_id: null,
    session_id: null,
    before_state: null,
    after_state: null,
    metadata: null,
    ip_address: null,
    request_id: null,
    duration_ms: null,
    status: 'SUCCESS',
    error_code: null,
    error_message: null,
  };

  beforeEach(() => {
    mockClient = {
      auditLog: {
        create: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
      },
    };

    mockTransactionContext = {
      transactionClient: null,
      get isInTransaction() {
        return this.transactionClient !== null;
      },
    };

    repository = new AuditLogRepository(mockClient, mockTransactionContext);
  });

  describe('create', () => {
    it('maps domain entity to snake_case for Prisma and returns domain entity', async () => {
      mockClient.auditLog.create.mockResolvedValue(fullPrismaResult);

      const input = new AuditLog({
        id: '',
        timestamp: new Date(),
        service: 'game-aggregator',
        action: AuditAction.BET_PLACED,
        actorType: ActorType.PLAYER,
        actorId: 'player-1',
        resourceType: ResourceType.TRANSACTION,
        resourceId: 'tx-123',
        status: AuditStatus.SUCCESS,
      });

      const result = await repository.create(input);

      expect(mockClient.auditLog.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          service: 'game-aggregator',
          action: AuditAction.BET_PLACED,
          actor_type: ActorType.PLAYER,
          actor_id: 'player-1',
          resource_type: ResourceType.TRANSACTION,
          resource_id: 'tx-123',
          status: AuditStatus.SUCCESS,
        }),
      });
      expect(result).toBeInstanceOf(AuditLog);
      expect(result.actorType).toBe('PLAYER');
    });

    it('maps optional JSON fields for Prisma', async () => {
      const prismaResult = {
        ...fullPrismaResult,
        id: 'audit-2',
        before_state: { name: 'old' },
        after_state: { name: 'new' },
        metadata: { browser: 'Chrome' },
        merchant_id: 'merchant-uuid',
      };
      mockClient.auditLog.create.mockResolvedValue(prismaResult);

      const input = new AuditLog({
        id: '',
        timestamp: new Date(),
        service: 'game-aggregator',
        action: AuditAction.SESSION_CREATED,
        actorType: ActorType.MERCHANT,
        actorId: 'merchant-1',
        resourceType: ResourceType.SESSION,
        resourceId: 'session-1',
        merchantId: 'merchant-uuid',
        status: AuditStatus.SUCCESS,
        beforeState: { name: 'old' },
        afterState: { name: 'new' },
        metadata: { browser: 'Chrome' },
      });

      const result = await repository.create(input);

      expect(result).toBeInstanceOf(AuditLog);
      expect(result.merchantId).toBe('merchant-uuid');
      expect(result.metadata).toEqual({ browser: 'Chrome' });
    });
  });

  describe('findWithFilters', () => {
    it('returns paginated results mapped to domain entities', async () => {
      mockClient.auditLog.findMany.mockResolvedValue([fullPrismaResult]);
      mockClient.auditLog.count.mockResolvedValue(1);

      const result = await repository.findWithFilters(
        {},
        { page: 1, pageSize: 20 },
      );

      expect(result.items).toHaveLength(1);
      expect(result.items[0]).toBeInstanceOf(AuditLog);
      expect(result.items[0].actorType).toBe('PLAYER');
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it('applies camelCase filters as snake_case where clause', async () => {
      mockClient.auditLog.findMany.mockResolvedValue([]);
      mockClient.auditLog.count.mockResolvedValue(0);

      await repository.findWithFilters(
        { actorType: 'PLAYER', actorId: 'player-1' },
        { page: 1, pageSize: 50 },
      );

      expect(mockClient.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { actor_type: 'PLAYER', actor_id: 'player-1' },
        }),
      );
    });

    it('calculates correct skip for pagination', async () => {
      mockClient.auditLog.findMany.mockResolvedValue([]);
      mockClient.auditLog.count.mockResolvedValue(100);

      const result = await repository.findWithFilters(
        {},
        { page: 3, pageSize: 25 },
      );

      expect(mockClient.auditLog.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 50, take: 25 }),
      );
      expect(result.page).toBe(3);
      expect(result.pageSize).toBe(25);
    });
  });
});
