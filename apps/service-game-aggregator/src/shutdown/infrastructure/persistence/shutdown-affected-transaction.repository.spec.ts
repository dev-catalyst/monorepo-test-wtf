import { ShutdownAffectedTransaction } from '../../domain/entities/shutdown-affected-transaction.entity';
import { ShutdownAffectedTransactionRepository } from './shutdown-affected-transaction.repository';

describe('ShutdownAffectedTransactionRepository', () => {
  let repository: ShutdownAffectedTransactionRepository;
  let mockClient: any;
  let mockTransactionContext: any;

  beforeEach(() => {
    mockClient = {
      shutdownAffectedTransaction: {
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
    it('maps domain entity to snake_case and returns domain entity', async () => {
      mockClient.shutdownAffectedTransaction.create.mockResolvedValue({
        id: 'affected-1',
        shutdown_id: 'sd-123',
        transaction_id: 'tx-456',
        round_id: 'round-789',
        player_id: 'player-1',
        merchant_id: 'merchant-1',
        session_id: 'session-1',
        action: 'BET',
        amount: 100.5,
        currency: 'USD',
        status: 'BLOCKED',
        details: null,
        created_at: new Date(),
      });

      const input = new ShutdownAffectedTransaction({
        id: '',
        shutdownId: 'sd-123',
        transactionId: 'tx-456',
        roundId: 'round-789',
        playerId: 'player-1',
        merchantId: 'merchant-1',
        sessionId: 'session-1',
        action: 'BET',
        amount: 100.5,
        currency: 'USD',
        status: 'BLOCKED',
        createdAt: new Date(),
      });

      const result = await repository.create(input);

      expect(
        mockClient.shutdownAffectedTransaction.create,
      ).toHaveBeenCalledWith({
        data: expect.objectContaining({
          shutdown_id: 'sd-123',
          transaction_id: 'tx-456',
          round_id: 'round-789',
          player_id: 'player-1',
          merchant_id: 'merchant-1',
          session_id: 'session-1',
          action: 'BET',
          amount: 100.5,
          currency: 'USD',
          status: 'BLOCKED',
        }),
      });
      expect(result).toBeInstanceOf(ShutdownAffectedTransaction);
      expect(result.shutdownId).toBe('sd-123');
      expect(result.amount).toBe(100.5);
    });

    it('handles optional fields', async () => {
      mockClient.shutdownAffectedTransaction.create.mockResolvedValue({
        id: 'affected-2',
        shutdown_id: 'sd-123',
        transaction_id: 'tx-456',
        round_id: null,
        player_id: 'player-1',
        merchant_id: 'merchant-1',
        session_id: 'session-1',
        action: 'PENDING',
        amount: 50,
        currency: 'EUR',
        status: 'REFUNDED',
        details: null,
        created_at: new Date(),
      });

      const input = new ShutdownAffectedTransaction({
        id: '',
        shutdownId: 'sd-123',
        transactionId: 'tx-456',
        playerId: 'player-1',
        merchantId: 'merchant-1',
        sessionId: 'session-1',
        action: 'PENDING',
        amount: 50,
        currency: 'EUR',
        status: 'REFUNDED',
        createdAt: new Date(),
      });

      const result = await repository.create(input);

      expect(result).toBeInstanceOf(ShutdownAffectedTransaction);
      expect(result.roundId).toBeUndefined();
    });
  });

  describe('findByShutdownId', () => {
    it('returns mapped domain entities', async () => {
      mockClient.shutdownAffectedTransaction.findMany.mockResolvedValue([
        {
          id: 'affected-1',
          shutdown_id: 'sd-123',
          transaction_id: 'tx-1',
          round_id: 'round-1',
          player_id: 'player-1',
          merchant_id: 'merchant-1',
          session_id: 'session-1',
          action: 'BET',
          amount: 100,
          currency: 'USD',
          status: 'BLOCKED',
          details: null,
          created_at: new Date('2026-01-01'),
        },
      ]);

      const result = await repository.findByShutdownId('sd-123');

      expect(result).toHaveLength(1);
      expect(result[0]).toBeInstanceOf(ShutdownAffectedTransaction);
      expect(result[0].playerId).toBe('player-1');
      expect(result[0].amount).toBe(100);
    });

    it('returns empty array when no affected transactions exist', async () => {
      mockClient.shutdownAffectedTransaction.findMany.mockResolvedValue([]);

      const result = await repository.findByShutdownId('non-existent');

      expect(result).toEqual([]);
    });
  });

  describe('transaction support', () => {
    it('uses transaction client when in transaction', async () => {
      const mockTxClient = {
        shutdownAffectedTransaction: {
          create: jest.fn().mockResolvedValue({
            id: 'affected-tx',
            shutdown_id: 'sd-123',
            transaction_id: 'tx-123',
            round_id: null,
            player_id: 'player-1',
            merchant_id: 'merchant-1',
            session_id: 'session-1',
            action: 'BET',
            amount: 100,
            currency: 'USD',
            status: 'BLOCKED',
            details: null,
            created_at: new Date(),
          }),
        },
      };

      mockTransactionContext.transactionClient = mockTxClient;

      const input = new ShutdownAffectedTransaction({
        id: '',
        shutdownId: 'sd-123',
        transactionId: 'tx-123',
        playerId: 'player-1',
        merchantId: 'merchant-1',
        sessionId: 'session-1',
        action: 'BET',
        amount: 100,
        currency: 'USD',
        status: 'BLOCKED',
        createdAt: new Date(),
      });

      await repository.create(input);

      expect(
        mockTxClient.shutdownAffectedTransaction.create,
      ).toHaveBeenCalled();
      expect(
        mockClient.shutdownAffectedTransaction.create,
      ).not.toHaveBeenCalled();
    });
  });
});
