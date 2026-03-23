import { ShutdownAuditAction } from '../../domain/dtos/shutdown-audit.dto';
import { ShutdownAffectedTransaction } from '../../domain/entities/shutdown-affected-transaction.entity';
import { ShutdownAuditLog } from '../../domain/entities/shutdown-audit-log.entity';
import { ShutdownAuditService } from './shutdown-audit.service';

describe('ShutdownAuditService', () => {
  let service: ShutdownAuditService;
  let mockDbContext: any;

  beforeEach(() => {
    mockDbContext = {
      shutdownRepository: {
        findAllActive: jest.fn(),
        findHistory: jest.fn(),
      },
      shutdownAuditRepository: {
        create: jest.fn(),
        findByShutdownId: jest.fn(),
      },
      shutdownAffectedTxRepository: {
        create: jest.fn(),
        findByShutdownId: jest.fn(),
      },
    };

    service = new ShutdownAuditService();
  });

  describe('logAction', () => {
    it('creates an audit log with all fields', async () => {
      const auditData = {
        shutdownId: 'sd-123',
        action: ShutdownAuditAction.TRIGGERED,
        details: { level: 'SYSTEM', reason: 'maintenance' },
        ipAddress: '192.0.2.1', // RFC 5737 TEST-NET IP
      };

      await service.logAction(mockDbContext, auditData);

      expect(mockDbContext.shutdownAuditRepository.create).toHaveBeenCalledWith(
        expect.any(ShutdownAuditLog),
      );

      const entity =
        mockDbContext.shutdownAuditRepository.create.mock.calls[0][0];
      expect(entity.shutdownId).toBe('sd-123');
      expect(entity.action).toBe(ShutdownAuditAction.TRIGGERED);
      expect(entity.details).toEqual({
        level: 'SYSTEM',
        reason: 'maintenance',
      });
      expect(entity.ipAddress).toBe('192.0.2.1');
    });

    it('creates audit log without optional fields', async () => {
      const auditData = {
        shutdownId: 'sd-123',
        action: ShutdownAuditAction.LIFTED,
        details: {},
      };

      await service.logAction(mockDbContext, auditData);

      const entity =
        mockDbContext.shutdownAuditRepository.create.mock.calls[0][0];
      expect(entity).toBeInstanceOf(ShutdownAuditLog);
      expect(entity.shutdownId).toBe('sd-123');
      expect(entity.action).toBe(ShutdownAuditAction.LIFTED);
      expect(entity.details).toEqual({});
      expect(entity.ipAddress).toBeUndefined();
    });
  });

  describe('recordBlockedTransaction', () => {
    it('records a blocked transaction', async () => {
      const transaction = {
        id: 'tx-123',
        roundId: 'round-456',
        playerId: 'player-1',
        merchantId: 'merchant-1',
        sessionId: 'session-1',
        amount: 100,
        currency: 'USD',
      };

      await service.recordBlockedTransaction(
        mockDbContext,
        'sd-123',
        transaction,
      );

      expect(
        mockDbContext.shutdownAffectedTxRepository.create,
      ).toHaveBeenCalledWith(expect.any(ShutdownAffectedTransaction));

      const entity =
        mockDbContext.shutdownAffectedTxRepository.create.mock.calls[0][0];
      expect(entity.shutdownId).toBe('sd-123');
      expect(entity.transactionId).toBe('tx-123');
      expect(entity.roundId).toBe('round-456');
      expect(entity.playerId).toBe('player-1');
      expect(entity.merchantId).toBe('merchant-1');
      expect(entity.sessionId).toBe('session-1');
      expect(entity.action).toBe('BET');
      expect(entity.amount).toBe(100);
      expect(entity.currency).toBe('USD');
      expect(entity.status).toBe('BLOCKED');
    });

    it('records blocked transaction without roundId', async () => {
      const transaction = {
        id: 'tx-123',
        playerId: 'player-1',
        merchantId: 'merchant-1',
        sessionId: 'session-2',
        amount: 50,
        currency: 'EUR',
      };

      await service.recordBlockedTransaction(
        mockDbContext,
        'sd-123',
        transaction,
      );

      const entity =
        mockDbContext.shutdownAffectedTxRepository.create.mock.calls[0][0];
      expect(entity).toBeInstanceOf(ShutdownAffectedTransaction);
      expect(entity.transactionId).toBe('tx-123');
      expect(entity.roundId).toBeUndefined();
      expect(entity.amount).toBe(50);
      expect(entity.currency).toBe('EUR');
      expect(entity.status).toBe('BLOCKED');
    });
  });

  describe('recordRefundedTransaction', () => {
    it('records a refunded transaction', async () => {
      const transaction = {
        originalTxId: 'tx-123',
        refundTxId: 'refund-456',
        roundId: 'round-789',
        playerId: 'player-1',
        merchantId: 'merchant-1',
        sessionId: 'session-1',
        amount: 100,
        currency: 'USD',
      };

      await service.recordRefundedTransaction(
        mockDbContext,
        'sd-123',
        transaction,
      );

      expect(
        mockDbContext.shutdownAffectedTxRepository.create,
      ).toHaveBeenCalledWith(expect.any(ShutdownAffectedTransaction));

      const entity =
        mockDbContext.shutdownAffectedTxRepository.create.mock.calls[0][0];
      expect(entity.shutdownId).toBe('sd-123');
      expect(entity.transactionId).toBe('tx-123');
      expect(entity.roundId).toBe('round-789');
      expect(entity.playerId).toBe('player-1');
      expect(entity.merchantId).toBe('merchant-1');
      expect(entity.sessionId).toBe('session-1');
      expect(entity.action).toBe('PENDING');
      expect(entity.amount).toBe(100);
      expect(entity.currency).toBe('USD');
      expect(entity.status).toBe('REFUNDED');
      expect(entity.details).toEqual({
        refundTxId: 'refund-456',
        originalTxId: 'tx-123',
      });
    });
  });
});
