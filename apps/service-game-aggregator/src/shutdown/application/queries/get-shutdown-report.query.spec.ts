import { ResourceNotFoundException, ShutdownLevel } from '@wtfstudios/common';

import { ShutdownAuditAction } from '../../domain/dtos/shutdown-audit.dto';
import { Shutdown } from '../../domain/entities/shutdown.entity';
import { GetShutdownReportQuery } from './get-shutdown-report.query';

describe('GetShutdownReportQuery', () => {
  let query: GetShutdownReportQuery;
  let mockDbContext: any;

  beforeEach(() => {
    mockDbContext = {
      shutdownRepository: {
        findById: jest.fn(),
      },
      shutdownAuditRepository: {
        findByShutdownId: jest.fn(),
      },
      shutdownAffectedTxRepository: {
        findByShutdownId: jest.fn(),
      },
    };

    query = new GetShutdownReportQuery();
    (query as any)._dbContext = mockDbContext;
  });

  describe('execute', () => {
    it('retrieves shutdown report for active shutdown', async () => {
      const activeShutdown = new Shutdown({
        shutdownId: 'sd-123',
        level: ShutdownLevel.SYSTEM,
        isActive: true,
        reason: 'maintenance',
      });

      const auditLogs = [
        {
          id: 'audit-1',
          shutdown_id: 'sd-123',
          action: ShutdownAuditAction.TRIGGERED,
          details: { level: 'SYSTEM' },
          ip_address: '192.0.2.1', // RFC 5737 TEST-NET IP
          created_at: new Date(),
        },
      ];

      const affectedTxs = [
        {
          id: 'affected-1',
          shutdown_id: 'sd-123',
          transaction_id: 'tx-1',
          player_id: 'player-1',
          merchant_id: 'merchant-1',
          action: 'BET',
          amount: { toNumber: () => 100 },
          currency: 'USD',
          status: 'BLOCKED',
          created_at: new Date(),
        },
      ];

      mockDbContext.shutdownRepository.findById.mockResolvedValue(
        activeShutdown,
      );
      mockDbContext.shutdownAuditRepository.findByShutdownId.mockResolvedValue(
        auditLogs,
      );
      mockDbContext.shutdownAffectedTxRepository.findByShutdownId.mockResolvedValue(
        affectedTxs,
      );

      const result = await query.execute({ shutdownId: 'sd-123' });

      expect(mockDbContext.shutdownRepository.findById).toHaveBeenCalledWith(
        'sd-123',
      );
      expect(
        mockDbContext.shutdownAuditRepository.findByShutdownId,
      ).toHaveBeenCalledWith('sd-123');
      expect(
        mockDbContext.shutdownAffectedTxRepository.findByShutdownId,
      ).toHaveBeenCalledWith('sd-123');

      expect(result.shutdown).toEqual(activeShutdown);
      expect(result.auditLogs).toEqual(auditLogs);
      expect(result.summary).toEqual({
        blockedTransactions: 1,
        refundedTransactions: 0,
        totalBlockedAmount: 100,
        totalRefundedAmount: 0,
        affectedPlayers: 1,
        affectedMerchants: 1,
      });
      expect(result.affectedTransactions).toEqual(affectedTxs);
    });

    it('throws error when shutdown not found', async () => {
      mockDbContext.shutdownRepository.findById.mockResolvedValue(null);

      await expect(
        query.execute({ shutdownId: 'non-existent' }),
      ).rejects.toThrow(ResourceNotFoundException);

      expect(mockDbContext.shutdownRepository.findById).toHaveBeenCalledWith(
        'non-existent',
      );
    });

    it('retrieves report for inactive shutdown', async () => {
      const inactiveShutdown = new Shutdown({
        shutdownId: 'sd-456',
        level: ShutdownLevel.GAME,
        gameId: 'game-1',
        isActive: false,
        reason: 'test',
      });

      mockDbContext.shutdownRepository.findById.mockResolvedValue(
        inactiveShutdown,
      );
      mockDbContext.shutdownAuditRepository.findByShutdownId.mockResolvedValue(
        [],
      );
      mockDbContext.shutdownAffectedTxRepository.findByShutdownId.mockResolvedValue(
        [],
      );

      const result = await query.execute({ shutdownId: 'sd-456' });

      expect(mockDbContext.shutdownRepository.findById).toHaveBeenCalledWith(
        'sd-456',
      );
      expect(result.shutdown).toEqual(inactiveShutdown);
      expect(result.summary.blockedTransactions).toBe(0);
      expect(result.affectedTransactions).toHaveLength(0);
    });

    it('calculates summary with multiple transactions and different statuses', async () => {
      const shutdown = new Shutdown({
        shutdownId: 'sd-789',
        level: ShutdownLevel.MERCHANT,
        merchantId: 'merchant-1',
        isActive: true,
        reason: 'test',
      });

      const affectedTxs = [
        {
          id: 'tx-1',
          shutdown_id: 'sd-789',
          transaction_id: 'tx-1',
          player_id: 'player-1',
          merchant_id: 'merchant-1',
          action: 'BET',
          amount: { toNumber: () => 100 },
          currency: 'USD',
          status: 'BLOCKED',
          created_at: new Date(),
        },
        {
          id: 'tx-2',
          shutdown_id: 'sd-789',
          transaction_id: 'tx-2',
          player_id: 'player-1',
          merchant_id: 'merchant-2',
          action: 'BET',
          amount: { toNumber: () => 250 },
          currency: 'USD',
          status: 'BLOCKED',
          created_at: new Date(),
        },
        {
          id: 'tx-3',
          shutdown_id: 'sd-789',
          transaction_id: 'tx-3',
          player_id: 'player-2',
          merchant_id: 'merchant-1',
          action: 'PENDING',
          amount: { toNumber: () => 50 },
          currency: 'EUR',
          status: 'REFUNDED',
          created_at: new Date(),
        },
        {
          id: 'tx-4',
          shutdown_id: 'sd-789',
          transaction_id: 'tx-4',
          player_id: 'player-2',
          merchant_id: 'merchant-2',
          action: 'PENDING',
          amount: { toNumber: () => 75 },
          currency: 'EUR',
          status: 'REFUNDED',
          created_at: new Date(),
        },
      ];

      mockDbContext.shutdownRepository.findById.mockResolvedValue(shutdown);
      mockDbContext.shutdownAuditRepository.findByShutdownId.mockResolvedValue(
        [],
      );
      mockDbContext.shutdownAffectedTxRepository.findByShutdownId.mockResolvedValue(
        affectedTxs,
      );

      const result = await query.execute({ shutdownId: 'sd-789' });

      expect(result.summary).toEqual({
        blockedTransactions: 2,
        refundedTransactions: 2,
        totalBlockedAmount: 350,
        totalRefundedAmount: 125,
        affectedPlayers: 2,
        affectedMerchants: 2,
      });
      expect(result.affectedTransactions).toHaveLength(4);
    });

    it('handles amounts without toNumber method (fallback to Number)', async () => {
      const shutdown = new Shutdown({
        shutdownId: 'sd-999',
        level: ShutdownLevel.SYSTEM,
        isActive: true,
        reason: 'test',
      });

      const affectedTxs = [
        {
          id: 'tx-1',
          shutdown_id: 'sd-999',
          transaction_id: 'tx-1',
          player_id: 'player-1',
          merchant_id: 'merchant-1',
          action: 'BET',
          amount: 100 as any, // Raw number without toNumber method
          currency: 'USD',
          status: 'BLOCKED',
          created_at: new Date(),
        },
        {
          id: 'tx-2',
          shutdown_id: 'sd-999',
          transaction_id: 'tx-2',
          player_id: 'player-1',
          merchant_id: 'merchant-1',
          action: 'PENDING',
          amount: 50 as any, // Raw number without toNumber method
          currency: 'USD',
          status: 'REFUNDED',
          created_at: new Date(),
        },
      ];

      mockDbContext.shutdownRepository.findById.mockResolvedValue(shutdown);
      mockDbContext.shutdownAuditRepository.findByShutdownId.mockResolvedValue(
        [],
      );
      mockDbContext.shutdownAffectedTxRepository.findByShutdownId.mockResolvedValue(
        affectedTxs,
      );

      const result = await query.execute({ shutdownId: 'sd-999' });

      expect(result.summary.totalBlockedAmount).toBe(100);
      expect(result.summary.totalRefundedAmount).toBe(50);
    });
  });
});
