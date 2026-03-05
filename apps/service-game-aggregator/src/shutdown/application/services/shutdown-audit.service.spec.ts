import { ShutdownAuditAction } from '../../domain/dtos/shutdown-audit.dto';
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
        {
          shutdown_id: 'sd-123',
          action: ShutdownAuditAction.TRIGGERED,
          details: { level: 'SYSTEM', reason: 'maintenance' },
          ip_address: '192.0.2.1', // RFC 5737 TEST-NET IP
        },
      );
    });

    it('creates audit log without optional fields', async () => {
      const auditData = {
        shutdownId: 'sd-123',
        action: ShutdownAuditAction.LIFTED,
        details: {},
      };

      await service.logAction(mockDbContext, auditData);

      expect(mockDbContext.shutdownAuditRepository.create).toHaveBeenCalledWith(
        {
          shutdown_id: 'sd-123',
          action: ShutdownAuditAction.LIFTED,
          details: {},
          ip_address: undefined,
        },
      );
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
      ).toHaveBeenCalledWith({
        shutdown_id: 'sd-123',
        transaction_id: 'tx-123',
        round_id: 'round-456',
        player_id: 'player-1',
        merchant_id: 'merchant-1',
        session_id: 'session-1',
        action: 'BET',
        amount: 100,
        currency: 'USD',
        status: 'BLOCKED',
      });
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

      expect(
        mockDbContext.shutdownAffectedTxRepository.create,
      ).toHaveBeenCalledWith({
        shutdown_id: 'sd-123',
        transaction_id: 'tx-123',
        round_id: undefined,
        player_id: 'player-1',
        merchant_id: 'merchant-1',
        session_id: 'session-2',
        action: 'BET',
        amount: 50,
        currency: 'EUR',
        status: 'BLOCKED',
      });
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
      ).toHaveBeenCalledWith({
        shutdown_id: 'sd-123',
        transaction_id: 'tx-123',
        round_id: 'round-789',
        player_id: 'player-1',
        merchant_id: 'merchant-1',
        session_id: 'session-1',
        action: 'PENDING',
        amount: 100,
        currency: 'USD',
        status: 'REFUNDED',
        details: {
          refundTxId: 'refund-456',
          originalTxId: 'tx-123',
        },
      });
    });
  });
});
