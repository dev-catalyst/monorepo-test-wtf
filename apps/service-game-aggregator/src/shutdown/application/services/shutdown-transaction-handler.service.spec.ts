import { Logger } from '@nestjs/common';

import { Currency, ShutdownLevel } from '@wtfstudios/common';

import { EventType } from '../../../common/domain/event.interface';
import { GameSession } from '../../../game/domain/entities/game-session.entity';
import { GameSessionStatus } from '../../../game/domain/enums/game-session.enum';
import { Transaction } from '../../../transaction/domain/entities/transaction.entity';
import { TransactionAction } from '../../../transaction/domain/enums/transaction-action.enum';
import { TransactionEvent } from '../../../transaction/domain/events/transaction.event';
import type { IShutdownAuditService } from './shutdown-audit.service.interface';
import { ShutdownTransactionHandlerService } from './shutdown-transaction-handler.service';

describe('ShutdownTransactionHandlerService', () => {
  let service: ShutdownTransactionHandlerService;
  let mockDbContext: any;
  let mockAuditService: jest.Mocked<IShutdownAuditService>;
  let mockMessageQueue: any;

  beforeEach(() => {
    mockDbContext = {
      transactionRepository: {
        list: jest.fn(),
        listBySessionIds: jest.fn(),
        create: jest.fn(),
      },
      gameSessionRepository: {
        findByIds: jest.fn(),
        findByMerchantId: jest.fn(),
      },
    };

    mockAuditService = {
      recordBlockedTransaction: jest.fn().mockResolvedValue(undefined),
      logAction: jest.fn(),
      recordRefundedTransaction: jest.fn().mockResolvedValue(undefined),
      getShutdownReport: jest.fn(),
    } as any;

    mockMessageQueue = {
      emit: jest.fn(),
    };

    service = new ShutdownTransactionHandlerService(
      mockDbContext,
      mockAuditService,
      mockMessageQueue,
    );

    // Mock logger to avoid console output in tests
    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('handlePendingTransactions', () => {
    it('finds and blocks pending transactions for SYSTEM shutdown', async () => {
      const pendingTransaction = new Transaction({
        transactionId: 'tx-1',
        action: TransactionAction.BET,
        amount: 100,
        currency: Currency.USD,
        gameId: 'game-1',
        playerId: 'player-1',
        roundId: 'round-1',
        isRoundClosed: false,
        sessionId: 'session-1',
        externalSessionId: 'ext-session-1',
      });

      const gameSession = new GameSession({
        gameSessionId: 'session-1',
        merchantId: 'merchant-1',
        gameId: 'game-1',
        playerId: 'player-1',
        currency: Currency.USD,
        externalSessionId: 'ext-session-1',
        returnUrl: 'https://example.com',
        language: 'en',
        isDemo: false,
        status: GameSessionStatus.ACTIVE,
      });

      mockDbContext.transactionRepository.list.mockResolvedValue([
        pendingTransaction,
      ]);
      mockDbContext.gameSessionRepository.findByIds.mockResolvedValue([
        gameSession,
      ]);

      const result = await service.handlePendingTransactions(
        'shutdown-1',
        ShutdownLevel.SYSTEM,
      );

      expect(mockDbContext.transactionRepository.list).toHaveBeenCalledWith({
        action: TransactionAction.BET,
        isRoundClosed: false,
      });

      expect(
        mockDbContext.gameSessionRepository.findByIds,
      ).toHaveBeenCalledWith(['session-1']);

      expect(mockAuditService.recordBlockedTransaction).toHaveBeenCalledWith(
        mockDbContext,
        'shutdown-1',
        {
          id: 'tx-1',
          roundId: 'round-1',
          playerId: 'player-1',
          merchantId: 'merchant-1',
          sessionId: 'session-1',
          amount: 100,
          currency: Currency.USD,
        },
      );

      expect(mockMessageQueue.emit).not.toHaveBeenCalled();

      expect(result).toEqual({
        found: 1,
        refunded: 0,
        completed: 1,
        errors: [],
      });
    });

    it('finds and blocks pending transactions for GAME shutdown with gameId filter', async () => {
      const pendingTransaction1 = new Transaction({
        transactionId: 'tx-1',
        action: TransactionAction.BET,
        amount: 100,
        currency: Currency.USD,
        gameId: 'game-1',
        playerId: 'player-1',
        roundId: 'round-1',
        isRoundClosed: false,
        sessionId: 'session-1',
        externalSessionId: 'ext-session-1',
      });

      const pendingTransaction2 = new Transaction({
        transactionId: 'tx-2',
        action: TransactionAction.BET,
        amount: 50,
        currency: Currency.USD,
        gameId: 'game-1',
        playerId: 'player-2',
        roundId: 'round-2',
        isRoundClosed: false,
        sessionId: 'session-2',
        externalSessionId: 'ext-session-2',
      });

      const gameSessions = [
        new GameSession({
          gameSessionId: 'session-1',
          merchantId: 'merchant-1',
          gameId: 'game-1',
          playerId: 'player-1',
          currency: Currency.USD,
          externalSessionId: 'ext-session-1',
          returnUrl: 'https://example.com',
          language: 'en',
          isDemo: false,
          status: GameSessionStatus.ACTIVE,
        }),
        new GameSession({
          gameSessionId: 'session-2',
          merchantId: 'merchant-2',
          gameId: 'game-1',
          playerId: 'player-2',
          currency: Currency.USD,
          externalSessionId: 'ext-session-2',
          returnUrl: 'https://example.com',
          language: 'en',
          isDemo: false,
          status: GameSessionStatus.ACTIVE,
        }),
      ];

      mockDbContext.transactionRepository.list.mockResolvedValue([
        pendingTransaction1,
        pendingTransaction2,
      ]);
      mockDbContext.gameSessionRepository.findByIds.mockResolvedValue(
        gameSessions,
      );

      const result = await service.handlePendingTransactions(
        'shutdown-2',
        ShutdownLevel.GAME,
        'game-1',
      );

      expect(mockDbContext.transactionRepository.list).toHaveBeenCalledWith({
        action: TransactionAction.BET,
        isRoundClosed: false,
        gameId: 'game-1',
      });

      expect(
        mockDbContext.gameSessionRepository.findByIds,
      ).toHaveBeenCalledWith(['session-1', 'session-2']);

      expect(mockAuditService.recordBlockedTransaction).toHaveBeenCalledTimes(
        2,
      );
      expect(result).toEqual({
        found: 2,
        refunded: 0,
        completed: 2,
        errors: [],
      });
    });

    it('finds and blocks pending transactions for GAME_MERCHANT shutdown scoped to the merchant', async () => {
      // tx-3 belongs to merchant-1 (matches shutdown) — should be processed
      const pendingTx1 = new Transaction({
        transactionId: 'tx-3',
        action: TransactionAction.BET,
        amount: 200,
        currency: Currency.EUR,
        gameId: 'game-2',
        playerId: 'player-3',
        roundId: 'round-3',
        isRoundClosed: false,
        sessionId: 'session-3',
        externalSessionId: 'ext-session-3',
      });

      // tx-4 belongs to merchant-9 (different merchant) — should be excluded
      const pendingTx2 = new Transaction({
        transactionId: 'tx-4',
        action: TransactionAction.BET,
        amount: 50,
        currency: Currency.EUR,
        gameId: 'game-2',
        playerId: 'player-4',
        roundId: 'round-4',
        isRoundClosed: false,
        sessionId: 'session-4',
        externalSessionId: 'ext-session-4',
      });

      const sessionMerchant1 = new GameSession({
        gameSessionId: 'session-3',
        merchantId: 'merchant-1', // matches shutdown merchantId
        gameId: 'game-2',
        playerId: 'player-3',
        currency: Currency.EUR,
        externalSessionId: 'ext-session-3',
        returnUrl: 'https://example.com',
        language: 'en',
        isDemo: false,
        status: GameSessionStatus.ACTIVE,
      });

      const sessionMerchant9 = new GameSession({
        gameSessionId: 'session-4',
        merchantId: 'merchant-9', // different merchant
        gameId: 'game-2',
        playerId: 'player-4',
        currency: Currency.EUR,
        externalSessionId: 'ext-session-4',
        returnUrl: 'https://example.com',
        language: 'en',
        isDemo: false,
        status: GameSessionStatus.ACTIVE,
      });

      mockDbContext.transactionRepository.list.mockResolvedValue([
        pendingTx1,
        pendingTx2,
      ]);
      mockDbContext.gameSessionRepository.findByIds.mockResolvedValue([
        sessionMerchant1,
        sessionMerchant9,
      ]);

      const result = await service.handlePendingTransactions(
        'shutdown-3',
        ShutdownLevel.GAME_MERCHANT,
        'game-2',
        'merchant-1',
      );

      expect(mockDbContext.transactionRepository.list).toHaveBeenCalledWith({
        action: TransactionAction.BET,
        isRoundClosed: false,
        gameId: 'game-2',
      });

      // Only tx-3 (merchant-1 session) is processed — tx-4 (merchant-9) is excluded
      expect(mockAuditService.recordBlockedTransaction).toHaveBeenCalledTimes(
        1,
      );
      expect(mockAuditService.recordBlockedTransaction).toHaveBeenCalledWith(
        mockDbContext,
        'shutdown-3',
        {
          id: 'tx-3',
          roundId: 'round-3',
          playerId: 'player-3',
          merchantId: 'merchant-1',
          sessionId: 'session-3',
          amount: 200,
          currency: Currency.EUR,
        },
      );

      expect(result).toEqual({
        found: 1,
        refunded: 0,
        completed: 1,
        errors: [],
      });
    });

    it('finds and blocks pending transactions for MERCHANT shutdown using DB-level session filter', async () => {
      const merchantSession = new GameSession({
        gameSessionId: 'session-m1',
        merchantId: 'merchant-5',
        gameId: 'game-3',
        playerId: 'player-5',
        currency: Currency.USD,
        externalSessionId: 'ext-session-m1',
        returnUrl: 'https://example.com',
        language: 'en',
        isDemo: false,
        status: GameSessionStatus.ACTIVE,
      });

      const pendingTransaction = new Transaction({
        transactionId: 'tx-m1',
        action: TransactionAction.BET,
        amount: 150,
        currency: Currency.USD,
        gameId: 'game-3',
        playerId: 'player-5',
        roundId: 'round-m1',
        isRoundClosed: false,
        sessionId: 'session-m1',
        externalSessionId: 'ext-session-m1',
      });

      mockDbContext.gameSessionRepository.findByMerchantId.mockResolvedValue([
        merchantSession,
      ]);
      // listBySessionIds returns only the merchant's transactions (DB-filtered)
      mockDbContext.transactionRepository.listBySessionIds.mockResolvedValue([
        pendingTransaction,
      ]);

      const result = await service.handlePendingTransactions(
        'shutdown-m',
        ShutdownLevel.MERCHANT,
        undefined,
        'merchant-5',
      );

      expect(
        mockDbContext.gameSessionRepository.findByMerchantId,
      ).toHaveBeenCalledWith('merchant-5');

      // Transactions are fetched via listBySessionIds, not list
      expect(
        mockDbContext.transactionRepository.listBySessionIds,
      ).toHaveBeenCalledWith(['session-m1'], {
        action: TransactionAction.BET,
        isRoundClosed: false,
      });
      expect(mockDbContext.transactionRepository.list).not.toHaveBeenCalled();

      expect(mockAuditService.recordBlockedTransaction).toHaveBeenCalledTimes(
        1,
      );
      expect(mockAuditService.recordBlockedTransaction).toHaveBeenCalledWith(
        mockDbContext,
        'shutdown-m',
        {
          id: 'tx-m1',
          roundId: 'round-m1',
          playerId: 'player-5',
          merchantId: 'merchant-5',
          sessionId: 'session-m1',
          amount: 150,
          currency: Currency.USD,
        },
      );

      expect(result).toEqual({
        found: 1,
        refunded: 0,
        completed: 1,
        errors: [],
      });
    });

    it('refunds pending transactions and emits Kafka events when refundPendingBets is true', async () => {
      const pendingTransaction = new Transaction({
        transactionId: 'tx-refund-1',
        action: TransactionAction.BET,
        amount: 100,
        currency: Currency.USD,
        gameId: 'game-1',
        playerId: 'player-1',
        roundId: 'round-1',
        isRoundClosed: false,
        sessionId: 'session-1',
        externalSessionId: 'ext-session-1',
      });

      const refundTx = new Transaction({
        transactionId: 'refund-tx-1',
        action: TransactionAction.REFUND,
        amount: 100,
        currency: Currency.USD,
        gameId: 'game-1',
        playerId: 'player-1',
        roundId: 'round-1',
        isRoundClosed: true,
        sessionId: 'session-1',
        externalSessionId: 'ext-session-1',
        betTransactionId: 'tx-refund-1',
      });

      const gameSession = new GameSession({
        gameSessionId: 'session-1',
        merchantId: 'merchant-1',
        gameId: 'game-1',
        playerId: 'player-1',
        currency: Currency.USD,
        externalSessionId: 'ext-session-1',
        returnUrl: 'https://example.com',
        language: 'en',
        isDemo: false,
        status: GameSessionStatus.ACTIVE,
      });

      mockDbContext.transactionRepository.list.mockResolvedValue([
        pendingTransaction,
      ]);
      mockDbContext.transactionRepository.create.mockResolvedValue(refundTx);
      mockDbContext.gameSessionRepository.findByIds.mockResolvedValue([
        gameSession,
      ]);

      const result = await service.handlePendingTransactions(
        'shutdown-refund',
        ShutdownLevel.SYSTEM,
        undefined,
        undefined,
        true,
      );

      expect(mockDbContext.transactionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          action: TransactionAction.REFUND,
          amount: 100,
          currency: Currency.USD,
          gameId: 'game-1',
          isRoundClosed: true,
          playerId: 'player-1',
          sessionId: 'session-1',
        }),
      );

      expect(mockAuditService.recordRefundedTransaction).toHaveBeenCalledWith(
        mockDbContext,
        'shutdown-refund',
        {
          originalTxId: 'tx-refund-1',
          refundTxId: 'refund-tx-1',
          roundId: 'round-1',
          playerId: 'player-1',
          merchantId: 'merchant-1',
          sessionId: 'session-1',
          amount: 100,
          currency: Currency.USD,
        },
      );

      expect(mockMessageQueue.emit).toHaveBeenCalledWith(
        expect.any(TransactionEvent),
      );
      const emittedEvent: TransactionEvent =
        mockMessageQueue.emit.mock.calls[0][0];
      expect(emittedEvent.eventType).toBe(EventType.TRANSACTION_REFUND_REQUEST);
      expect(emittedEvent.payload.merchantId).toBe('merchant-1');
      expect(emittedEvent.payload.transaction).toEqual(refundTx);

      expect(mockAuditService.recordBlockedTransaction).not.toHaveBeenCalled();

      expect(result).toEqual({
        found: 1,
        refunded: 1,
        completed: 0,
        errors: [],
      });
    });

    it('returns empty result when no pending transactions found', async () => {
      mockDbContext.transactionRepository.list.mockResolvedValue([]);
      mockDbContext.transactionRepository.listBySessionIds.mockResolvedValue(
        [],
      );
      mockDbContext.gameSessionRepository.findByIds.mockResolvedValue([]);

      const result = await service.handlePendingTransactions(
        'shutdown-4',
        ShutdownLevel.SYSTEM,
      );

      expect(mockDbContext.transactionRepository.list).toHaveBeenCalledWith({
        action: TransactionAction.BET,
        isRoundClosed: false,
      });

      expect(mockAuditService.recordBlockedTransaction).not.toHaveBeenCalled();

      expect(result).toEqual({
        found: 0,
        refunded: 0,
        completed: 0,
        errors: [],
      });
    });

    it('throws error when GAME shutdown is triggered without gameId', async () => {
      await expect(
        service.handlePendingTransactions('shutdown-5', ShutdownLevel.GAME),
      ).rejects.toThrow('gameId is required for GAME level shutdowns');

      expect(mockDbContext.transactionRepository.list).not.toHaveBeenCalled();
      expect(mockAuditService.recordBlockedTransaction).not.toHaveBeenCalled();
    });

    it('throws error when GAME_MERCHANT shutdown is triggered without gameId', async () => {
      await expect(
        service.handlePendingTransactions(
          'shutdown-6',
          ShutdownLevel.GAME_MERCHANT,
          undefined,
          'merchant-1',
        ),
      ).rejects.toThrow('gameId is required for GAME_MERCHANT level shutdowns');

      expect(mockDbContext.transactionRepository.list).not.toHaveBeenCalled();
      expect(mockAuditService.recordBlockedTransaction).not.toHaveBeenCalled();
    });

    it('throws error when GAME_MERCHANT shutdown is triggered without merchantId', async () => {
      await expect(
        service.handlePendingTransactions(
          'shutdown-6b',
          ShutdownLevel.GAME_MERCHANT,
          'game-1',
          undefined,
        ),
      ).rejects.toThrow(
        'merchantId is required for GAME_MERCHANT level shutdowns',
      );

      expect(mockDbContext.transactionRepository.list).not.toHaveBeenCalled();
      expect(mockAuditService.recordBlockedTransaction).not.toHaveBeenCalled();
    });

    it('throws error when MERCHANT shutdown is triggered without merchantId', async () => {
      await expect(
        service.handlePendingTransactions(
          'shutdown-m2',
          ShutdownLevel.MERCHANT,
        ),
      ).rejects.toThrow('merchantId is required for MERCHANT level shutdowns');

      expect(mockDbContext.transactionRepository.list).not.toHaveBeenCalled();
      expect(
        mockDbContext.transactionRepository.listBySessionIds,
      ).not.toHaveBeenCalled();
      expect(mockAuditService.recordBlockedTransaction).not.toHaveBeenCalled();
    });

    it('records errors for individual transaction failures but continues processing', async () => {
      const transaction1 = new Transaction({
        transactionId: 'tx-1',
        action: TransactionAction.BET,
        amount: 100,
        currency: Currency.USD,
        gameId: 'game-1',
        playerId: 'player-1',
        roundId: 'round-1',
        isRoundClosed: false,
        sessionId: 'session-1',
        externalSessionId: 'ext-session-1',
      });

      const transaction2 = new Transaction({
        transactionId: 'tx-2',
        action: TransactionAction.BET,
        amount: 50,
        currency: Currency.USD,
        gameId: 'game-1',
        playerId: 'player-2',
        roundId: 'round-2',
        isRoundClosed: false,
        sessionId: 'session-2',
        externalSessionId: 'ext-session-2',
      });

      const gameSessions = [
        new GameSession({
          gameSessionId: 'session-1',
          merchantId: 'merchant-1',
          gameId: 'game-1',
          playerId: 'player-1',
          currency: Currency.USD,
          externalSessionId: 'ext-session-1',
          returnUrl: 'https://example.com',
          language: 'en',
          isDemo: false,
          status: GameSessionStatus.ACTIVE,
        }),
        new GameSession({
          gameSessionId: 'session-2',
          merchantId: 'merchant-2',
          gameId: 'game-1',
          playerId: 'player-2',
          currency: Currency.USD,
          externalSessionId: 'ext-session-2',
          returnUrl: 'https://example.com',
          language: 'en',
          isDemo: false,
          status: GameSessionStatus.ACTIVE,
        }),
      ];

      mockDbContext.transactionRepository.list.mockResolvedValue([
        transaction1,
        transaction2,
      ]);
      mockDbContext.gameSessionRepository.findByIds.mockResolvedValue(
        gameSessions,
      );

      // First call succeeds, second call fails
      mockAuditService.recordBlockedTransaction
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('Database error'));

      const result = await service.handlePendingTransactions(
        'shutdown-7',
        ShutdownLevel.SYSTEM,
      );

      expect(mockAuditService.recordBlockedTransaction).toHaveBeenCalledTimes(
        2,
      );

      expect(result).toEqual({
        found: 2,
        refunded: 0,
        completed: 1,
        errors: [
          {
            transactionId: 'tx-2',
            error: 'Database error',
          },
        ],
      });
    });

    it('logs progress and completion messages', async () => {
      const logSpy = jest.spyOn(Logger.prototype, 'log');

      mockDbContext.transactionRepository.list.mockResolvedValue([]);
      mockDbContext.gameSessionRepository.findByIds.mockResolvedValue([]);

      await service.handlePendingTransactions(
        'shutdown-8',
        ShutdownLevel.SYSTEM,
      );

      expect(logSpy).toHaveBeenCalledWith(
        'Handling pending transactions for shutdown shutdown-8 at level SYSTEM',
      );

      expect(logSpy).toHaveBeenCalledWith(
        'Found 0 pending transactions for shutdown shutdown-8',
      );
    });

    it('logs errors when transaction queries fail', async () => {
      const errorSpy = jest.spyOn(Logger.prototype, 'error');

      mockDbContext.transactionRepository.list.mockRejectedValue(
        new Error('Query failed'),
      );

      await expect(
        service.handlePendingTransactions('shutdown-9', ShutdownLevel.SYSTEM),
      ).rejects.toThrow('Query failed');

      expect(errorSpy).toHaveBeenCalledWith(
        'Error handling pending transactions for shutdown shutdown-9',
        expect.any(Error),
      );
    });
  });
});
