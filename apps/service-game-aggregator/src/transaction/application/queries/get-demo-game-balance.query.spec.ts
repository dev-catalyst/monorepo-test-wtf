import { Currency } from '@wtfstudios/common';

import { Transaction } from '../../domain/entities/transaction.entity';
import { TransactionAction } from '../../domain/enums/transaction-action.enum';
import { GetDemoGameBalanceQuery } from './get-demo-game-balance.query';

describe('GetDemoGameBalanceQuery', () => {
  let query: GetDemoGameBalanceQuery;
  let mockDemoBalanceService: {
    getBalance: jest.Mock;
    setBalance: jest.Mock;
    adjustBalance: jest.Mock;
  };
  let mockDbContext: {
    transactionRepository: { list: jest.Mock };
  };

  const makeTransaction = (
    overrides?: Partial<ConstructorParameters<typeof Transaction>[0]>,
  ) =>
    new Transaction({
      transactionId: 'tx-1',
      action: TransactionAction.BET,
      amount: 50,
      currency: Currency.USD,
      gameId: 'game-1',
      isRoundClosed: false,
      playerId: 'player-1',
      sessionId: 'session-1',
      externalSessionId: 'ext-session-1',
      ...overrides,
    });

  beforeEach(() => {
    jest.clearAllMocks();

    mockDemoBalanceService = {
      getBalance: jest.fn(),
      setBalance: jest.fn(),
      adjustBalance: jest.fn(),
    };

    mockDbContext = {
      transactionRepository: { list: jest.fn() },
    };

    query = new GetDemoGameBalanceQuery(mockDemoBalanceService as any);
    (query as any)._dbContext = mockDbContext;
  });

  describe('cache hit', () => {
    it('should apply BET delta atomically via adjustBalance', async () => {
      mockDemoBalanceService.getBalance.mockResolvedValue(10000);
      mockDemoBalanceService.adjustBalance.mockResolvedValue(9950);

      const tx = makeTransaction({
        action: TransactionAction.BET,
        amount: 50,
      });
      const result = await query.execute({ transaction: tx });

      expect(result.balance).toBe(9950);
      expect(result.transactionId).toBe('tx-1');
      expect(mockDemoBalanceService.adjustBalance).toHaveBeenCalledWith(
        'session-1',
        -50,
      );
      expect(mockDbContext.transactionRepository.list).not.toHaveBeenCalled();
    });

    it('should apply WIN delta atomically', async () => {
      mockDemoBalanceService.getBalance.mockResolvedValue(9500);
      mockDemoBalanceService.adjustBalance.mockResolvedValue(9600);

      const tx = makeTransaction({
        action: TransactionAction.WIN,
        amount: 100,
      });
      const result = await query.execute({ transaction: tx });

      expect(result.balance).toBe(9600);
      expect(mockDemoBalanceService.adjustBalance).toHaveBeenCalledWith(
        'session-1',
        100,
      );
    });

    it('should apply REFUND delta atomically', async () => {
      mockDemoBalanceService.getBalance.mockResolvedValue(9500);
      mockDemoBalanceService.adjustBalance.mockResolvedValue(9550);

      const tx = makeTransaction({
        action: TransactionAction.REFUND,
        amount: 50,
      });
      const result = await query.execute({ transaction: tx });

      expect(result.balance).toBe(9550);
      expect(mockDemoBalanceService.adjustBalance).toHaveBeenCalledWith(
        'session-1',
        50,
      );
    });

    it('should apply zero delta for BALANCE action', async () => {
      mockDemoBalanceService.getBalance.mockResolvedValue(9500);
      mockDemoBalanceService.adjustBalance.mockResolvedValue(9500);

      const tx = makeTransaction({
        action: TransactionAction.BALANCE,
        amount: 0,
      });
      const result = await query.execute({ transaction: tx });

      expect(result.balance).toBe(9500);
      expect(mockDemoBalanceService.adjustBalance).toHaveBeenCalledWith(
        'session-1',
        0,
      );
    });

    it('should not call setBalance on cache hit', async () => {
      mockDemoBalanceService.getBalance.mockResolvedValue(10000);
      mockDemoBalanceService.adjustBalance.mockResolvedValue(9950);

      const tx = makeTransaction();
      await query.execute({ transaction: tx });

      expect(mockDemoBalanceService.setBalance).not.toHaveBeenCalled();
    });
  });

  describe('cache miss', () => {
    it('should replay from DB and seed cache', async () => {
      mockDemoBalanceService.getBalance.mockResolvedValue(null);
      mockDbContext.transactionRepository.list.mockResolvedValue([
        makeTransaction({
          transactionId: 'tx-prev-1',
          action: TransactionAction.BET,
          amount: 100,
        }),
        makeTransaction({
          transactionId: 'tx-prev-2',
          action: TransactionAction.WIN,
          amount: 150,
        }),
        makeTransaction({
          transactionId: 'tx-1',
          action: TransactionAction.BET,
          amount: 50,
        }),
      ]);

      const tx = makeTransaction({
        action: TransactionAction.BET,
        amount: 50,
      });
      const result = await query.execute({ transaction: tx });

      // 10000 - 100 + 150 - 50 = 10000
      expect(result.balance).toBe(10000);
      expect(result.transactionId).toBe('tx-1');
      expect(mockDbContext.transactionRepository.list).toHaveBeenCalledWith({
        sessionId: 'session-1',
      });
      expect(mockDemoBalanceService.setBalance).toHaveBeenCalledWith(
        'session-1',
        10000,
      );
    });

    it('should return starting balance when no transactions exist', async () => {
      mockDemoBalanceService.getBalance.mockResolvedValue(null);
      mockDbContext.transactionRepository.list.mockResolvedValue([]);

      const tx = makeTransaction({
        action: TransactionAction.BALANCE,
        amount: 0,
      });
      const result = await query.execute({ transaction: tx });

      expect(result.balance).toBe(10000);
      expect(mockDemoBalanceService.setBalance).toHaveBeenCalledWith(
        'session-1',
        10000,
      );
    });

    it('should not call adjustBalance on cache miss', async () => {
      mockDemoBalanceService.getBalance.mockResolvedValue(null);
      mockDbContext.transactionRepository.list.mockResolvedValue([]);

      const tx = makeTransaction();
      await query.execute({ transaction: tx });

      expect(mockDemoBalanceService.adjustBalance).not.toHaveBeenCalled();
    });
  });
});
