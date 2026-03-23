import { ResourceNotFoundException, ShutdownLevel } from '@wtfstudios/common';

import { ShutdownAuditAction } from '../../domain/dtos/shutdown-audit.dto';
import { ShutdownAffectedTransaction } from '../../domain/entities/shutdown-affected-transaction.entity';
import { ShutdownAuditLog } from '../../domain/entities/shutdown-audit-log.entity';
import { Shutdown } from '../../domain/entities/shutdown.entity';
import { GetShutdownReportQuery } from './get-shutdown-report.query';

function makeAffectedTx(
  overrides: Partial<
    ConstructorParameters<typeof ShutdownAffectedTransaction>[0]
  >,
): ShutdownAffectedTransaction {
  return new ShutdownAffectedTransaction({
    id: 'tx-1',
    shutdownId: 'sd-123',
    transactionId: 'tx-1',
    playerId: 'player-1',
    merchantId: 'merchant-1',
    sessionId: 'session-1',
    action: 'BET',
    amount: 100,
    currency: 'USD',
    status: 'BLOCKED',
    createdAt: new Date(),
    ...overrides,
  });
}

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
        new ShutdownAuditLog({
          id: 'audit-1',
          shutdownId: 'sd-123',
          action: ShutdownAuditAction.TRIGGERED,
          details: { level: 'SYSTEM' },
          ipAddress: '192.0.2.1',
          createdAt: new Date(),
        }),
      ];

      const affectedTxs = [makeAffectedTx({ amount: 100 })];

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
        makeAffectedTx({
          id: 'tx-1',
          shutdownId: 'sd-789',
          amount: 100,
          playerId: 'player-1',
          merchantId: 'merchant-1',
          status: 'BLOCKED',
        }),
        makeAffectedTx({
          id: 'tx-2',
          shutdownId: 'sd-789',
          amount: 250,
          playerId: 'player-1',
          merchantId: 'merchant-2',
          status: 'BLOCKED',
        }),
        makeAffectedTx({
          id: 'tx-3',
          shutdownId: 'sd-789',
          amount: 50,
          playerId: 'player-2',
          merchantId: 'merchant-1',
          action: 'PENDING',
          currency: 'EUR',
          status: 'REFUNDED',
        }),
        makeAffectedTx({
          id: 'tx-4',
          shutdownId: 'sd-789',
          amount: 75,
          playerId: 'player-2',
          merchantId: 'merchant-2',
          action: 'PENDING',
          currency: 'EUR',
          status: 'REFUNDED',
        }),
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

    it('handles plain number amounts', async () => {
      const shutdown = new Shutdown({
        shutdownId: 'sd-999',
        level: ShutdownLevel.SYSTEM,
        isActive: true,
        reason: 'test',
      });

      const affectedTxs = [
        makeAffectedTx({
          id: 'tx-1',
          shutdownId: 'sd-999',
          amount: 100,
          status: 'BLOCKED',
        }),
        makeAffectedTx({
          id: 'tx-2',
          shutdownId: 'sd-999',
          amount: 50,
          action: 'PENDING',
          status: 'REFUNDED',
        }),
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
