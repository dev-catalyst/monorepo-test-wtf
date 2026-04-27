import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';
import { GameRoundStatus } from '@wtfstudios/game-client';

import type { IMetricsCollector } from '../../../common/application/metrics/metrics-collector.interface';
import { MetricToken } from '../../../common/di-tokens';
import { PlayBetCommand } from './play-bet.command';

describe('PlayBetCommand', () => {
  let command: PlayBetCommand;
  let mockHttpService: { post: jest.Mock };
  let mockConfigService: { getOrThrow: jest.Mock };
  let mockSessionContext: {
    sessionId: string;
    playerId: string;
    merchantId: string;
    currency: string;
    gameId: string;
  };
  let mockBalanceCache: {
    getBalance: jest.Mock;
    setBalance: jest.Mock;
    invalidate: jest.Mock;
  };
  let mockDbContext: {
    gameRoundRepository: {
      create: jest.Mock;
      get: jest.Mock;
      update: jest.Mock;
    };
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
  };
  let metricsCollector: jest.Mocked<IMetricsCollector>;

  const aggregatorUrl = 'http://localhost:1180/api/transactions/wtf';

  beforeEach(() => {
    mockHttpService = { post: jest.fn() };
    mockConfigService = {
      getOrThrow: jest.fn().mockReturnValue(aggregatorUrl),
    };
    mockSessionContext = {
      sessionId: 'session-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      currency: 'USD',
      gameId: 'game-1',
    };
    mockBalanceCache = {
      getBalance: jest.fn(),
      setBalance: jest.fn(),
      invalidate: jest.fn(),
    };
    mockDbContext = {
      gameRoundRepository: {
        create: jest.fn().mockImplementation((round) => ({
          ...round,
          gameRoundId: 'round-123',
        })),
        get: jest.fn().mockResolvedValue({
          gameRoundId: 'round-123',
          status: GameRoundStatus.INITIALIZED,
        }),
        update: jest.fn().mockResolvedValue(undefined),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };
    metricsCollector = {
      record: jest.fn(),
      flush: jest.fn(),
      clear: jest.fn(),
    };

    command = new PlayBetCommand(
      mockHttpService as any,
      mockConfigService as any,
      mockSessionContext as any,
      mockBalanceCache as any,
    );

    (command as any)._dbContext = mockDbContext;
    (command as any)._eventDispatcher = { dispatchEvents: jest.fn() };
    (command as any)._metricsCollector = metricsCollector;
  });

  it('should place bet, update round, and populate balance cache on success', async () => {
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 9500,
      transaction_id: 'tx-abc',
    });

    const result = await command.execute({ amount: 50, hash: 'test-hash' });

    expect(result).toEqual({
      balance: 9500,
      transaction_id: 'tx-abc',
      round_id: 'round-123',
    });
    expect(mockDbContext.gameRoundRepository.create).toHaveBeenCalled();
    expect(mockHttpService.post).toHaveBeenCalledWith(aggregatorUrl, {
      action: 'BET',
      amount: 50,
      session_id: 'session-1',
      round_id: 'round-123',
    });
    expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith({
      gameRoundId: 'round-123',
      status: GameRoundStatus.WAGERED,
    });
    expect(mockBalanceCache.setBalance).toHaveBeenCalledWith(
      'player-1',
      'merchant-1',
      'USD',
      9500,
    );
  });

  it('should default balance to 0 when aggregator returns falsy balance', async () => {
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 0,
      transaction_id: 'tx-abc',
    });

    const result = await command.execute({ amount: 50, hash: 'test-hash' });

    expect(result.balance).toBe(0);
    expect(mockBalanceCache.setBalance).toHaveBeenCalledWith(
      'player-1',
      'merchant-1',
      'USD',
      0,
    );
  });

  it('should throw when aggregator returns invalid response', async () => {
    mockHttpService.post.mockResolvedValue(null);

    await expect(
      command.execute({ amount: 50, hash: 'test-hash' }),
    ).rejects.toThrow(BusinessLogicException);
    expect(mockBalanceCache.setBalance).not.toHaveBeenCalled();
  });

  describe('aggregator error code mapping', () => {
    it('should map INSUFFICIENT_FUNDS to INSUFFICIENT_BALANCE', async () => {
      mockHttpService.post.mockResolvedValue({
        status: 'error',
        error_code: 'INSUFFICIENT_FUNDS',
        error_description: 'Not enough balance',
      });

      await expect(
        command.execute({ amount: 50, hash: 'test-hash' }),
      ).rejects.toMatchObject(
        expect.objectContaining({
          response: expect.objectContaining({
            error: expect.objectContaining({
              code: ApiErrorCode.INSUFFICIENT_BALANCE,
            }),
          }),
        }),
      );
    });

    it('should map PLAYER_BLOCKED to PLAYER_BLOCKED', async () => {
      mockHttpService.post.mockResolvedValue({
        status: 'error',
        error_code: 'PLAYER_BLOCKED',
        error_description: 'Account suspended',
      });

      await expect(
        command.execute({ amount: 50, hash: 'test-hash' }),
      ).rejects.toMatchObject(
        expect.objectContaining({
          response: expect.objectContaining({
            error: expect.objectContaining({
              code: ApiErrorCode.PLAYER_BLOCKED,
            }),
          }),
        }),
      );
    });

    it('should map INTERNAL_ERROR to BET_REJECTED_BY_MERCHANT', async () => {
      mockHttpService.post.mockResolvedValue({
        status: 'error',
        error_code: 'INTERNAL_ERROR',
        error_description: 'Service unavailable',
      });

      await expect(
        command.execute({ amount: 50, hash: 'test-hash' }),
      ).rejects.toMatchObject(
        expect.objectContaining({
          response: expect.objectContaining({
            error: expect.objectContaining({
              code: ApiErrorCode.BET_REJECTED_BY_MERCHANT,
            }),
          }),
        }),
      );
    });

    it('should map unknown error codes to BET_REJECTED_BY_MERCHANT', async () => {
      mockHttpService.post.mockResolvedValue({
        status: 'error',
        error_code: 'SOME_UNKNOWN_CODE',
        error_description: 'Something happened',
      });

      await expect(
        command.execute({ amount: 50, hash: 'test-hash' }),
      ).rejects.toMatchObject(
        expect.objectContaining({
          response: expect.objectContaining({
            error: expect.objectContaining({
              code: ApiErrorCode.BET_REJECTED_BY_MERCHANT,
            }),
          }),
        }),
      );
      expect(mockBalanceCache.setBalance).not.toHaveBeenCalled();
    });
  });

  it('should wrap HTTP failure in BusinessLogicException', async () => {
    mockHttpService.post.mockRejectedValue(new Error('Network error'));

    await expect(
      command.execute({ amount: 50, hash: 'test-hash' }),
    ).rejects.toThrow(BusinessLogicException);
  });

  it('should re-throw BusinessLogicException as-is', async () => {
    const ble = new BusinessLogicException(
      ApiErrorCode.INTERNAL_SERVICE_ERROR,
      'test error',
      'details',
    );
    mockHttpService.post.mockRejectedValue(ble);

    await expect(
      command.execute({ amount: 50, hash: 'test-hash' }),
    ).rejects.toBe(ble);
  });

  describe('decimal precision validation', () => {
    it('should reject amount with more than 6 decimal places', async () => {
      await expect(
        command.execute({ amount: 1.1234567, hash: 'test-hash' }),
      ).rejects.toThrow(BusinessLogicException);

      expect(mockDbContext.gameRoundRepository.create).not.toHaveBeenCalled();
    });

    it('should reject amount in scientific notation with excessive precision', async () => {
      await expect(
        command.execute({ amount: 1e-10, hash: 'test-hash' }),
      ).rejects.toThrow(BusinessLogicException);

      expect(mockDbContext.gameRoundRepository.create).not.toHaveBeenCalled();
    });

    it('should accept amount with exactly 6 decimal places', async () => {
      mockHttpService.post.mockResolvedValue({
        status: 'success',
        balance: 9000,
        transaction_id: 'tx-abc',
      });

      const result = await command.execute({
        amount: 1.123456,
        hash: 'test-hash',
      });

      expect(result.balance).toBe(9000);
    });

    it('should accept whole number amount', async () => {
      mockHttpService.post.mockResolvedValue({
        status: 'success',
        balance: 9000,
        transaction_id: 'tx-abc',
      });

      const result = await command.execute({ amount: 100, hash: 'test-hash' });

      expect(result.balance).toBe(9000);
    });
  });

  describe('AmountConverter.toAPI validation', () => {
    it('should reject amount exceeding MAX_SAFE_AMOUNT', async () => {
      const exceedingSafeAmount =
        Math.floor(Number.MAX_SAFE_INTEGER / 1_000_000) + 1;

      await expect(
        command.execute({ amount: exceedingSafeAmount, hash: 'test-hash' }),
      ).rejects.toThrow(BusinessLogicException);

      expect(mockHttpService.post).not.toHaveBeenCalled();
    });

    it('should reject Infinity', async () => {
      await expect(
        command.execute({ amount: Infinity, hash: 'test-hash' }),
      ).rejects.toThrow(BusinessLogicException);

      expect(mockHttpService.post).not.toHaveBeenCalled();
    });

    it('should reject NaN', async () => {
      await expect(
        command.execute({ amount: NaN, hash: 'test-hash' }),
      ).rejects.toThrow(BusinessLogicException);

      expect(mockHttpService.post).not.toHaveBeenCalled();
    });
  });

  it('should cancel round and not start transaction when aggregator fails', async () => {
    mockHttpService.post.mockRejectedValue(new Error('Network error'));

    await expect(
      command.execute({ amount: 50, hash: 'test-hash' }),
    ).rejects.toThrow();

    expect(mockDbContext.startTransaction).not.toHaveBeenCalled();
    expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith({
      gameRoundId: 'round-123',
      status: GameRoundStatus.CANCELED,
    });
  });

  it('should cancel round when aggregator returns error response', async () => {
    mockHttpService.post.mockResolvedValue({
      status: 'error',
      error_code: 'INSUFFICIENT_FUNDS',
      error_description: 'Not enough balance',
    });

    await expect(
      command.execute({ amount: 50, hash: 'test-hash' }),
    ).rejects.toThrow();

    expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith({
      gameRoundId: 'round-123',
      status: GameRoundStatus.CANCELED,
    });
  });

  it('should rollback transaction and cancel round when DB update fails', async () => {
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 9500,
      transaction_id: 'tx-abc',
    });
    mockDbContext.gameRoundRepository.get.mockResolvedValue({
      gameRoundId: 'round-123',
      status: GameRoundStatus.INITIALIZED,
    });
    mockDbContext.gameRoundRepository.update
      .mockRejectedValueOnce(new Error('DB write failed'))
      .mockResolvedValueOnce(undefined);

    await expect(
      command.execute({ amount: 50, hash: 'test-hash' }),
    ).rejects.toThrow();

    expect(mockDbContext.startTransaction).toHaveBeenCalled();
    expect(mockDbContext.rollbackTransaction).toHaveBeenCalled();
  });

  describe('metrics', () => {
    it('should record rounds_created counter after round creation', async () => {
      mockHttpService.post.mockResolvedValue({
        status: 'success',
        balance: 9500,
        transaction_id: 'tx-abc',
      });

      await command.execute({ amount: 50, hash: 'test-hash' });

      expect(metricsCollector.record).toHaveBeenCalledWith({
        type: 'counter',
        name: MetricToken.ROUNDS_CREATED_TOTAL,
        labels: { game_id: 'game-1', merchant_id: 'merchant-1' },
      });
    });

    it('should record bets and bet_amount counters on successful bet', async () => {
      mockHttpService.post.mockResolvedValue({
        status: 'success',
        balance: 9500,
        transaction_id: 'tx-abc',
      });

      await command.execute({ amount: 50, hash: 'test-hash' });

      expect(metricsCollector.record).toHaveBeenCalledWith({
        type: 'counter',
        name: MetricToken.BETS_TOTAL,
        labels: { game_id: 'game-1', merchant_id: 'merchant-1' },
      });
      expect(metricsCollector.record).toHaveBeenCalledWith({
        type: 'counter',
        name: MetricToken.BET_AMOUNT_TOTAL,
        labels: {
          game_id: 'game-1',
          merchant_id: 'merchant-1',
          currency: 'USD',
        },
        value: 50,
      });
    });

    it('should record bet_failures counter on aggregator error', async () => {
      mockHttpService.post.mockResolvedValue({
        status: 'error',
        error_code: 'INSUFFICIENT_FUNDS',
        error_description: 'Not enough',
      });

      await expect(
        command.execute({ amount: 50, hash: 'test-hash' }),
      ).rejects.toThrow();

      expect(metricsCollector.record).toHaveBeenCalledWith({
        type: 'counter',
        name: MetricToken.BET_FAILURES_TOTAL,
        labels: {
          game_id: 'game-1',
          merchant_id: 'merchant-1',
          error_code: ApiErrorCode.INSUFFICIENT_BALANCE,
        },
      });
    });

    it('should record bet_failures counter on network error', async () => {
      mockHttpService.post.mockRejectedValue(new Error('Network error'));

      await expect(
        command.execute({ amount: 50, hash: 'test-hash' }),
      ).rejects.toThrow();

      expect(metricsCollector.record).toHaveBeenCalledWith({
        type: 'counter',
        name: MetricToken.BET_FAILURES_TOTAL,
        labels: {
          game_id: 'game-1',
          merchant_id: 'merchant-1',
          error_code: ApiErrorCode.INTERNAL_SERVICE_ERROR,
        },
      });
    });

    it('should not record bet success counters when aggregator fails', async () => {
      mockHttpService.post.mockRejectedValue(new Error('Network error'));

      await expect(
        command.execute({ amount: 50, hash: 'test-hash' }),
      ).rejects.toThrow();

      expect(metricsCollector.record).not.toHaveBeenCalledWith(
        expect.objectContaining({ name: MetricToken.BETS_TOTAL }),
      );
      expect(metricsCollector.record).not.toHaveBeenCalledWith(
        expect.objectContaining({ name: MetricToken.BET_AMOUNT_TOTAL }),
      );
    });
  });

  it('flushes metrics via the base class after successful commit', async () => {
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 9500,
      transaction_id: 'tx-abc',
    });

    await command.execute({ amount: 50, hash: 'test-hash' });

    expect(metricsCollector.flush).toHaveBeenCalled();
  });

  it('flushes failure metrics before rethrowing on aggregator error', async () => {
    mockHttpService.post.mockRejectedValueOnce(new Error('network down'));

    await expect(
      command.execute({ amount: 50, hash: 'test-hash' }),
    ).rejects.toThrow();

    expect(metricsCollector.record).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'counter',
        name: MetricToken.BET_FAILURES_TOTAL,
      }),
    );
    expect(metricsCollector.flush).toHaveBeenCalled();
  });

  it('records BET_FAILURES_TOTAL with UNKNOWN when the error code is not in ApiErrorCode', async () => {
    // HTTP succeeds so the command proceeds past aggregator validation.
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 9500,
      transaction_id: 'tx-abc',
    });
    // DB update inside implementation() throws a plain Error (not a BusinessLogicException),
    // which bubbles through the base-class rollback and hits the outer catch.
    // Since it is not a BusinessLogicException, rawCode = 'UNKNOWN'.
    mockDbContext.gameRoundRepository.update
      .mockRejectedValueOnce(new Error('Raw DB failure'))
      .mockResolvedValueOnce(undefined); // best-effort CANCELED update in catch

    await expect(
      command.execute({ amount: 50, hash: 'test-hash' }),
    ).rejects.toThrow();

    expect(metricsCollector.record).toHaveBeenCalledWith(
      expect.objectContaining({
        name: MetricToken.BET_FAILURES_TOTAL,
        labels: expect.objectContaining({ error_code: 'UNKNOWN' }),
      }),
    );
    expect(metricsCollector.flush).toHaveBeenCalled();
  });
});
