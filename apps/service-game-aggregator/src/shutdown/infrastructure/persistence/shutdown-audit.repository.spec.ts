import { ShutdownAuditAction } from '../../domain/dtos/shutdown-audit.dto';
import { ShutdownAuditLog } from '../../domain/entities/shutdown-audit-log.entity';
import { ShutdownAuditRepository } from './shutdown-audit.repository';

describe('ShutdownAuditRepository', () => {
  let repository: ShutdownAuditRepository;
  let mockClient: any;
  let mockTransactionContext: any;

  beforeEach(() => {
    mockClient = {
      shutdownAuditLog: {
        create: jest.fn(),
        findMany: jest.fn(),
      },
    };

    mockTransactionContext = {
      transactionClient: null,
      get isInTransaction() {
        return this.transactionClient !== null;
      },
    };

    repository = new ShutdownAuditRepository(
      mockClient,
      mockTransactionContext,
    );
  });

  describe('create', () => {
    it('maps domain entity to snake_case and returns domain entity', async () => {
      mockClient.shutdownAuditLog.create.mockResolvedValue({
        id: 'audit-1',
        shutdown_id: 'sd-123',
        action: ShutdownAuditAction.TRIGGERED,
        actor_id: 'admin-1',
        details: { level: 'SYSTEM', reason: 'maintenance' },
        ip_address: '192.0.2.1',
        created_at: new Date(),
      });

      const input = new ShutdownAuditLog({
        id: '',
        shutdownId: 'sd-123',
        action: ShutdownAuditAction.TRIGGERED,
        actorId: 'admin-1',
        details: { level: 'SYSTEM', reason: 'maintenance' },
        ipAddress: '192.0.2.1',
        createdAt: new Date(),
      });

      const result = await repository.create(input);

      expect(mockClient.shutdownAuditLog.create).toHaveBeenCalledWith({
        data: {
          shutdown_id: 'sd-123',
          action: ShutdownAuditAction.TRIGGERED,
          actor_id: 'admin-1',
          details: { level: 'SYSTEM', reason: 'maintenance' },
          ip_address: '192.0.2.1',
        },
      });
      expect(result).toBeInstanceOf(ShutdownAuditLog);
      expect(result.shutdownId).toBe('sd-123');
      expect(result.actorId).toBe('admin-1');
    });

    it('handles optional fields', async () => {
      mockClient.shutdownAuditLog.create.mockResolvedValue({
        id: 'audit-2',
        shutdown_id: 'sd-123',
        action: ShutdownAuditAction.LIFTED,
        actor_id: null,
        details: {},
        ip_address: null,
        created_at: new Date(),
      });

      const input = new ShutdownAuditLog({
        id: '',
        shutdownId: 'sd-123',
        action: ShutdownAuditAction.LIFTED,
        details: {},
        createdAt: new Date(),
      });

      const result = await repository.create(input);

      expect(result).toBeInstanceOf(ShutdownAuditLog);
      expect(result.actorId).toBeUndefined();
      expect(result.ipAddress).toBeUndefined();
    });
  });

  describe('findByShutdownId', () => {
    it('returns mapped domain entities', async () => {
      mockClient.shutdownAuditLog.findMany.mockResolvedValue([
        {
          id: 'audit-1',
          shutdown_id: 'sd-123',
          action: ShutdownAuditAction.TRIGGERED,
          actor_id: 'admin-1',
          details: {},
          ip_address: '192.0.2.1',
          created_at: new Date('2026-01-01'),
        },
      ]);

      const result = await repository.findByShutdownId('sd-123');

      expect(result).toHaveLength(1);
      expect(result[0]).toBeInstanceOf(ShutdownAuditLog);
      expect(result[0].shutdownId).toBe('sd-123');
    });

    it('returns empty array when no logs exist', async () => {
      mockClient.shutdownAuditLog.findMany.mockResolvedValue([]);

      const result = await repository.findByShutdownId('non-existent');

      expect(result).toEqual([]);
    });
  });

  describe('transaction support', () => {
    it('uses transaction client when in transaction', async () => {
      const mockTxClient = {
        shutdownAuditLog: {
          create: jest.fn().mockResolvedValue({
            id: 'audit-tx',
            shutdown_id: 'sd-123',
            action: ShutdownAuditAction.TRIGGERED,
            actor_id: null,
            details: {},
            ip_address: null,
            created_at: new Date(),
          }),
        },
      };

      mockTransactionContext.transactionClient = mockTxClient;

      const input = new ShutdownAuditLog({
        id: '',
        shutdownId: 'sd-123',
        action: ShutdownAuditAction.TRIGGERED,
        details: {},
        createdAt: new Date(),
      });

      await repository.create(input);

      expect(mockTxClient.shutdownAuditLog.create).toHaveBeenCalled();
      expect(mockClient.shutdownAuditLog.create).not.toHaveBeenCalled();
    });
  });
});
