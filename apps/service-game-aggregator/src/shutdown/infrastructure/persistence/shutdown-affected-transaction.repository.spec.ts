import { ShutdownAffectedTransactionRepository } from './shutdown-affected-transaction.repository';

describe('ShutdownAffectedTransactionRepository', () => {
  let repository: ShutdownAffectedTransactionRepository;
  let mockClient: any;
  let mockTransactionContext: any;

  beforeEach(() => {
    mockClient = {
      shutdownAffectedTransactions: {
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

    repository = new ShutdownAffectedTransactionRepository(
      mockClient,
      mockTransactionContext,
    );
  });

  describe('create', () => {
    it('creates an affected transaction record', async () => {
      const txData = {
        shutdown_id: 'sd-123',
        transaction_id: 'tx-456',
        round_id: 'round-789',
        player_id: 'player-1',
        merchant_id: 'merchant-1',
        action: 'BET',
        amount: 100.5,
        currency: 'USD',
        status: 'BLOCKED',
      };

      const expectedResult = {
        id: 'affected-1',
        ...txData,
        created_at: new Date(),
      };

      mockClient.shutdownAffectedTransactions.create.mockResolvedValue(
        expectedResult,
      );

      const result = await repository.create(txData);

      expect(
        mockClient.shutdownAffectedTransactions.create,
      ).toHaveBeenCalledWith({
        data: txData,
      });
      expect(result).toEqual(expectedResult);
    });

    it('creates record without optional round_id', async () => {
      const txData = {
        shutdown_id: 'sd-123',
        transaction_id: 'tx-456',
        player_id: 'player-1',
        merchant_id: 'merchant-1',
        action: 'PENDING',
        amount: 50,
        currency: 'EUR',
        status: 'REFUNDED',
      };

      mockClient.shutdownAffectedTransactions.create.mockResolvedValue({
        id: 'affected-2',
        ...txData,
        round_id: null,
        created_at: new Date(),
      });

      await repository.create(txData as any);

      expect(
        mockClient.shutdownAffectedTransactions.create,
      ).toHaveBeenCalledWith({
        data: txData,
      });
    });
  });

  describe('findByShutdownId', () => {
    it('finds all affected transactions for a shutdown', async () => {
      const shutdownId = 'sd-123';
      const mockTransactions = [
        {
          id: 'affected-1',
          shutdown_id: shutdownId,
          transaction_id: 'tx-1',
          round_id: 'round-1',
          player_id: 'player-1',
          merchant_id: 'merchant-1',
          action: 'BET',
          amount: { toNumber: () => 100 },
          currency: 'USD',
          status: 'BLOCKED',
          created_at: new Date('2026-01-01'),
        },
        {
          id: 'affected-2',
          shutdown_id: shutdownId,
          transaction_id: 'tx-2',
          round_id: null,
          player_id: 'player-2',
          merchant_id: 'merchant-1',
          action: 'PENDING',
          amount: { toNumber: () => 50 },
          currency: 'EUR',
          status: 'REFUNDED',
          created_at: new Date('2026-01-02'),
        },
      ];

      mockClient.shutdownAffectedTransactions.findMany.mockResolvedValue(
        mockTransactions,
      );

      const result = await repository.findByShutdownId(shutdownId);

      expect(
        mockClient.shutdownAffectedTransactions.findMany,
      ).toHaveBeenCalledWith({
        where: { shutdown_id: shutdownId },
        orderBy: { created_at: 'asc' },
      });
      expect(result).toEqual(mockTransactions);
    });

    it('returns empty array when no affected transactions exist', async () => {
      mockClient.shutdownAffectedTransactions.findMany.mockResolvedValue([]);

      const result = await repository.findByShutdownId('non-existent');

      expect(result).toEqual([]);
    });
  });

  describe('transaction support', () => {
    it('uses transaction client when in transaction', async () => {
      const mockTxClient = {
        shutdownAffectedTransactions: {
          create: jest.fn().mockResolvedValue({ id: 'affected-tx' }),
        },
      };

      mockTransactionContext.transactionClient = mockTxClient;

      await repository.create({
        shutdown_id: 'sd-123',
        transaction_id: 'tx-123',
        player_id: 'player-1',
        merchant_id: 'merchant-1',
        action: 'BET',
        amount: 100,
        currency: 'USD',
        status: 'BLOCKED',
      } as any);

      expect(
        mockTxClient.shutdownAffectedTransactions.create,
      ).toHaveBeenCalled();
      expect(
        mockClient.shutdownAffectedTransactions.create,
      ).not.toHaveBeenCalled();
    });
  });
});
