import { ShutdownAuditAction } from '../../domain/dtos/shutdown-audit.dto';
import { ShutdownAuditRepository } from './shutdown-audit.repository';

describe('ShutdownAuditRepository', () => {
  let repository: ShutdownAuditRepository;
  let mockClient: any;
  let mockTransactionContext: any;

  beforeEach(() => {
    mockClient = {
      shutdownAuditLogs: {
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
    it('creates an audit log record', async () => {
      const auditData = {
        shutdown_id: 'sd-123',
        action: ShutdownAuditAction.TRIGGERED,
        actor_id: 'admin-1',
        details: { level: 'SYSTEM', reason: 'maintenance' },
        ip_address: '192.0.2.1', // RFC 5737 TEST-NET IP
      };

      const expectedResult = {
        id: 'audit-1',
        ...auditData,
        created_at: new Date(),
      };

      mockClient.shutdownAuditLogs.create.mockResolvedValue(expectedResult);

      const result = await repository.create(auditData);

      expect(mockClient.shutdownAuditLogs.create).toHaveBeenCalledWith({
        data: auditData,
      });
      expect(result).toEqual(expectedResult);
    });

    it('creates audit log without optional fields', async () => {
      const auditData = {
        shutdown_id: 'sd-123',
        action: ShutdownAuditAction.LIFTED,
        details: {},
      };

      mockClient.shutdownAuditLogs.create.mockResolvedValue({
        id: 'audit-2',
        ...auditData,
        actor_id: null,
        ip_address: null,
        created_at: new Date(),
      });

      await repository.create(auditData as any);

      expect(mockClient.shutdownAuditLogs.create).toHaveBeenCalledWith({
        data: auditData,
      });
    });
  });

  describe('findByShutdownId', () => {
    it('finds all audit logs for a shutdown', async () => {
      const shutdownId = 'sd-123';
      const mockLogs = [
        {
          id: 'audit-1',
          shutdown_id: shutdownId,
          action: ShutdownAuditAction.TRIGGERED,
          actor_id: 'admin-1',
          details: {},
          ip_address: '192.0.2.1', // RFC 5737 TEST-NET IP
          created_at: new Date('2026-01-01'),
        },
        {
          id: 'audit-2',
          shutdown_id: shutdownId,
          action: ShutdownAuditAction.LIFTED,
          actor_id: 'admin-2',
          details: {},
          ip_address: '192.0.2.2', // RFC 5737 TEST-NET IP
          created_at: new Date('2026-01-02'),
        },
      ];

      mockClient.shutdownAuditLogs.findMany.mockResolvedValue(mockLogs);

      const result = await repository.findByShutdownId(shutdownId);

      expect(mockClient.shutdownAuditLogs.findMany).toHaveBeenCalledWith({
        where: { shutdown_id: shutdownId },
        orderBy: { created_at: 'asc' },
      });
      expect(result).toEqual(mockLogs);
    });

    it('returns empty array when no logs exist', async () => {
      mockClient.shutdownAuditLogs.findMany.mockResolvedValue([]);

      const result = await repository.findByShutdownId('non-existent');

      expect(result).toEqual([]);
    });
  });

  describe('transaction support', () => {
    it('uses transaction client when in transaction', async () => {
      const mockTxClient = {
        shutdownAuditLogs: {
          create: jest.fn().mockResolvedValue({ id: 'audit-tx' }),
        },
      };

      mockTransactionContext.transactionClient = mockTxClient;

      await repository.create({
        shutdown_id: 'sd-123',
        action: ShutdownAuditAction.TRIGGERED,
        details: {},
      } as any);

      expect(mockTxClient.shutdownAuditLogs.create).toHaveBeenCalled();
      expect(mockClient.shutdownAuditLogs.create).not.toHaveBeenCalled();
    });
  });
});
