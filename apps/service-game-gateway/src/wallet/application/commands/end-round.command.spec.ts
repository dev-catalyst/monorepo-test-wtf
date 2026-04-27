import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';
import { GameRoundStatus } from '@wtfstudios/game-client';

import type { IMetricsCollector } from '../../../common/application/metrics/metrics-collector.interface';
import { MetricToken } from '../../../common/di-tokens';
import { GameRound } from '../../../game-round/domain/entities/game-round.entity';
import { EndRoundCommand } from './end-round.command';

describe('EndRoundCommand', () => {
  let command: EndRoundCommand;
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
  let mockMathModelService: {
    isMultiStep: jest.Mock;
    getMultipliers: jest.Mock;
  };
  let mockDbContext: {
    gameRoundRepository: { get: jest.Mock; update: jest.Mock };
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
  };
  let metricsCollector: jest.Mocked<IMetricsCollector>;

  const aggregatorUrl = 'http://localhost:1180/api/transactions/wtf';

  const makeGameRound = (
    overrides?: Partial<ConstructorParameters<typeof GameRound>[0]>,
  ) =>
    new GameRound({
      gameRoundId: 'round-123',
      currency: 'USD' as any,
      gameId: 'game-1',
      merchantId: 'merchant-1',
      playerId: 'player-1',
      sessionId: 'session-1',
      status: GameRoundStatus.WAGERED,
      betAmount: 50,
      winAmount: 100,
      createdAt: new Date(Date.now() - 5000),
      ...overrides,
    });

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
    mockMathModelService = {
      isMultiStep: jest.fn().mockReturnValue(false),
      getMultipliers: jest.fn().mockReturnValue(null),
    };
    mockDbContext = {
      gameRoundRepository: {
        get: jest.fn(),
        update: jest.fn(),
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

    command = new EndRoundCommand(
      mockHttpService as any,
      mockConfigService as any,
      mockSessionContext as any,
      mockBalanceCache as any,
      mockMathModelService as any,
    );

    (command as any)._dbContext = mockDbContext;
    (command as any)._eventDispatcher = { dispatchEvents: jest.fn() };
    (command as any)._metricsCollector = metricsCollector;
  });

  it('should end round, update status, and populate balance cache on success', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 10100,
      transaction_id: 'tx-win-1',
      round_id: 'round-123',
    });

    const result = await command.execute({
      round_id: 'round-123',
      hash: 'test-hash',
    });

    expect(result).toEqual({
      balance: 10100,
      transaction_id: 'tx-win-1',
      round_id: 'round-123',
      win_amount: 100,
    });
    expect(mockHttpService.post).toHaveBeenCalledWith(aggregatorUrl, {
      action: 'WIN',
      amount: 100,
      is_round_closed: false,
      session_id: 'session-1',
      round_id: 'round-123',
    });
    expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith({
      gameRoundId: 'round-123',
      status: GameRoundStatus.COMPLETED,
    });
    expect(mockBalanceCache.setBalance).toHaveBeenCalledWith(
      'player-1',
      'merchant-1',
      'USD',
      10100,
    );
  });

  it('should default balance to 0 when aggregator returns falsy balance', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 0,
      transaction_id: 'tx-win-1',
      round_id: 'round-123',
    });

    const result = await command.execute({
      round_id: 'round-123',
      hash: 'test-hash',
    });

    expect(result.balance).toBe(0);
    expect(mockBalanceCache.setBalance).toHaveBeenCalledWith(
      'player-1',
      'merchant-1',
      'USD',
      0,
    );
  });

  it('should throw when round is not found', async () => {
    mockDbContext.gameRoundRepository.get.mockResolvedValue(null);

    await expect(
      command.execute({ round_id: 'round-missing', hash: 'test-hash' }),
    ).rejects.toThrow(BusinessLogicException);
    expect(mockHttpService.post).not.toHaveBeenCalled();
    expect(mockBalanceCache.setBalance).not.toHaveBeenCalled();
  });

  it('should throw when round is not in WAGERED status', async () => {
    const gameRound = makeGameRound({ status: GameRoundStatus.COMPLETED });
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);

    await expect(
      command.execute({ round_id: 'round-123', hash: 'test-hash' }),
    ).rejects.toThrow(BusinessLogicException);
    expect(mockHttpService.post).not.toHaveBeenCalled();
    expect(mockBalanceCache.setBalance).not.toHaveBeenCalled();
  });

  it('should throw when session does not match', async () => {
    const gameRound = makeGameRound({ sessionId: 'other-session' });
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);

    await expect(
      command.execute({ round_id: 'round-123', hash: 'test-hash' }),
    ).rejects.toThrow(BusinessLogicException);
    expect(mockHttpService.post).not.toHaveBeenCalled();
    expect(mockBalanceCache.setBalance).not.toHaveBeenCalled();
  });

  it('should throw when aggregator returns invalid response', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockHttpService.post.mockResolvedValue(null);

    await expect(
      command.execute({ round_id: 'round-123', hash: 'test-hash' }),
    ).rejects.toThrow(BusinessLogicException);
    expect(mockBalanceCache.setBalance).not.toHaveBeenCalled();
  });

  describe('aggregator error code mapping', () => {
    it('should map INSUFFICIENT_FUNDS to INSUFFICIENT_BALANCE', async () => {
      const gameRound = makeGameRound();
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockHttpService.post.mockResolvedValue({
        status: 'error',
        error_code: 'INSUFFICIENT_FUNDS',
        error_description: 'Not enough balance',
      });

      await expect(
        command.execute({ round_id: 'round-123', hash: 'test-hash' }),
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
      const gameRound = makeGameRound();
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockHttpService.post.mockResolvedValue({
        status: 'error',
        error_code: 'PLAYER_BLOCKED',
        error_description: 'Account suspended',
      });

      await expect(
        command.execute({ round_id: 'round-123', hash: 'test-hash' }),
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
      const gameRound = makeGameRound();
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockHttpService.post.mockResolvedValue({
        status: 'error',
        error_code: 'INTERNAL_ERROR',
        error_description: 'Service unavailable',
      });

      await expect(
        command.execute({ round_id: 'round-123', hash: 'test-hash' }),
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
      const gameRound = makeGameRound();
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockHttpService.post.mockResolvedValue({
        status: 'error',
        error_code: 'SOME_UNKNOWN_CODE',
        error_description: 'Something went wrong',
      });

      await expect(
        command.execute({ round_id: 'round-123', hash: 'test-hash' }),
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
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockHttpService.post.mockRejectedValue(new Error('Network error'));

    await expect(
      command.execute({ round_id: 'round-123', hash: 'test-hash' }),
    ).rejects.toThrow(BusinessLogicException);
  });

  it('should re-throw BusinessLogicException as-is', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    const ble = new BusinessLogicException(
      ApiErrorCode.INTERNAL_SERVICE_ERROR,
      'test error',
      'details',
    );
    mockHttpService.post.mockRejectedValue(ble);

    await expect(
      command.execute({ round_id: 'round-123', hash: 'test-hash' }),
    ).rejects.toBe(ble);
  });

  it('should not start transaction when HTTP call fails', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockHttpService.post.mockRejectedValue(new Error('Network error'));

    await expect(
      command.execute({ round_id: 'round-123', hash: 'test-hash' }),
    ).rejects.toThrow();

    expect(mockDbContext.startTransaction).not.toHaveBeenCalled();
  });

  it('should rollback transaction when DB update fails', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 10100,
      transaction_id: 'tx-win-1',
      round_id: 'round-123',
    });
    mockDbContext.gameRoundRepository.update.mockRejectedValue(
      new Error('DB write failed'),
    );

    await expect(
      command.execute({ round_id: 'round-123', hash: 'test-hash' }),
    ).rejects.toThrow();

    expect(mockDbContext.startTransaction).toHaveBeenCalled();
    expect(mockDbContext.rollbackTransaction).toHaveBeenCalled();
  });

  describe('implicit cashout for multi-step rounds', () => {
    it('should compute implicit cashout amount when round has steps and is not closed', async () => {
      const gameRound = makeGameRound({
        currentStep: 3,
        isRoundClosed: false,
        eventType: 'LADYBOY_PLAY',
        riskLevel: 'LOW',
      });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockMathModelService.isMultiStep.mockReturnValue(true);
      mockMathModelService.getMultipliers.mockReturnValue({
        LOW: [
          10, 8, 6, 5, 4, 3.5, 3, 2.5, 2, 1.8, 1.6, 1.4, 1.2, 1, 0.8, 0.5, 0.3,
          0.2,
        ],
      });
      mockHttpService.post.mockResolvedValue({
        status: 'success',
        balance: 10250,
        transaction_id: 'tx-win-implicit',
        round_id: 'round-123',
      });

      const result = await command.execute({
        round_id: 'round-123',
        hash: 'test-hash',
      });

      // Implicit cashout: multiplierTable[18 - 3] = multiplierTable[15] = 0.5
      // winAmount = betAmount(50) * 0.5 = 25
      expect(mockDbContext.gameRoundRepository.update).toHaveBeenCalledWith({
        gameRoundId: 'round-123',
        winAmount: 25,
        isRoundClosed: true,
      });
      expect(mockHttpService.post).toHaveBeenCalledWith(
        aggregatorUrl,
        expect.objectContaining({ amount: 25 }),
      );
      expect(result.win_amount).toBe(25);
    });

    it('should skip implicit cashout when round has no steps', async () => {
      const gameRound = makeGameRound({
        currentStep: 0,
        eventType: 'LADYBOY_PLAY',
      });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockMathModelService.isMultiStep.mockReturnValue(true);
      mockHttpService.post.mockResolvedValue({
        status: 'success',
        balance: 10100,
        transaction_id: 'tx-win-1',
        round_id: 'round-123',
      });

      await command.execute({ round_id: 'round-123', hash: 'test-hash' });

      // Should use the round's original winAmount (100), not compute implicit cashout
      expect(mockMathModelService.getMultipliers).not.toHaveBeenCalled();
      expect(mockHttpService.post).toHaveBeenCalledWith(
        aggregatorUrl,
        expect.objectContaining({ amount: 100 }),
      );
    });

    it('should skip implicit cashout when round is already closed', async () => {
      const gameRound = makeGameRound({
        currentStep: 3,
        isRoundClosed: true,
        eventType: 'LADYBOY_PLAY',
        riskLevel: 'LOW',
      });
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockMathModelService.isMultiStep.mockReturnValue(true);
      mockHttpService.post.mockResolvedValue({
        status: 'success',
        balance: 10100,
        transaction_id: 'tx-win-1',
        round_id: 'round-123',
      });

      await command.execute({ round_id: 'round-123', hash: 'test-hash' });

      // Should use the round's winAmount directly, not recompute
      expect(mockMathModelService.getMultipliers).not.toHaveBeenCalled();
      expect(mockHttpService.post).toHaveBeenCalledWith(
        aggregatorUrl,
        expect.objectContaining({ amount: 100 }),
      );
    });
  });

  describe('metrics', () => {
    it('should record rounds_completed and win_amount counters on success', async () => {
      const gameRound = makeGameRound();
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockHttpService.post.mockResolvedValue({
        status: 'success',
        balance: 10100,
        transaction_id: 'tx-win-1',
      });

      await command.execute({ round_id: 'round-123', hash: 'test-hash' });

      expect(metricsCollector.record).toHaveBeenCalledWith({
        type: 'counter',
        name: MetricToken.ROUNDS_COMPLETED_TOTAL,
        labels: {
          game_id: 'game-1',
          merchant_id: 'merchant-1',
          status: GameRoundStatus.COMPLETED,
        },
      });
      expect(metricsCollector.record).toHaveBeenCalledWith({
        type: 'counter',
        name: MetricToken.WIN_AMOUNT_TOTAL,
        labels: {
          game_id: 'game-1',
          merchant_id: 'merchant-1',
          currency: 'USD',
        },
        value: 100,
      });
    });

    it('should record round duration histogram on success', async () => {
      const gameRound = makeGameRound();
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockHttpService.post.mockResolvedValue({
        status: 'success',
        balance: 10100,
        transaction_id: 'tx-win-1',
      });

      await command.execute({ round_id: 'round-123', hash: 'test-hash' });

      expect(metricsCollector.record).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'histogram',
          name: MetricToken.ROUND_DURATION_SECONDS,
          labels: { game_id: 'game-1' },
          value: expect.any(Number),
        }),
      );
      const histogramCall = (metricsCollector.record.mock.calls as any[]).find(
        ([arg]) => arg.name === MetricToken.ROUND_DURATION_SECONDS,
      );
      expect(histogramCall[0].value).toBeGreaterThan(0);
    });

    it('should record settlement_failures counter on aggregator error', async () => {
      const gameRound = makeGameRound();
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockHttpService.post.mockResolvedValue({
        status: 'error',
        error_code: 'INSUFFICIENT_FUNDS',
        error_description: 'Not enough',
      });

      await expect(
        command.execute({ round_id: 'round-123', hash: 'test-hash' }),
      ).rejects.toThrow();

      expect(metricsCollector.record).toHaveBeenCalledWith({
        type: 'counter',
        name: MetricToken.SETTLEMENT_FAILURES_TOTAL,
        labels: {
          game_id: 'game-1',
          merchant_id: 'merchant-1',
          error_code: ApiErrorCode.INSUFFICIENT_BALANCE,
        },
      });
    });

    it('should record settlement_failures counter on network error', async () => {
      const gameRound = makeGameRound();
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockHttpService.post.mockRejectedValue(new Error('Network error'));

      await expect(
        command.execute({ round_id: 'round-123', hash: 'test-hash' }),
      ).rejects.toThrow();

      expect(metricsCollector.record).toHaveBeenCalledWith({
        type: 'counter',
        name: MetricToken.SETTLEMENT_FAILURES_TOTAL,
        labels: {
          game_id: 'game-1',
          merchant_id: 'merchant-1',
          error_code: ApiErrorCode.INTERNAL_SERVICE_ERROR,
        },
      });
    });

    it('should not record success metrics when aggregator fails', async () => {
      const gameRound = makeGameRound();
      mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
      mockHttpService.post.mockRejectedValue(new Error('Network error'));

      await expect(
        command.execute({ round_id: 'round-123', hash: 'test-hash' }),
      ).rejects.toThrow();

      expect(metricsCollector.record).not.toHaveBeenCalledWith(
        expect.objectContaining({ name: MetricToken.ROUNDS_COMPLETED_TOTAL }),
      );
      expect(metricsCollector.record).not.toHaveBeenCalledWith(
        expect.objectContaining({ name: MetricToken.WIN_AMOUNT_TOTAL }),
      );
      expect(metricsCollector.record).not.toHaveBeenCalledWith(
        expect.objectContaining({ name: MetricToken.ROUND_DURATION_SECONDS }),
      );
    });
  });

  it('flushes metrics after successful commit', async () => {
    const gameRound = makeGameRound();
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 10100,
      transaction_id: 'tx-win-1',
      round_id: 'round-123',
    });

    await command.execute({ round_id: 'round-123', hash: 'test-hash' });

    expect(metricsCollector.flush).toHaveBeenCalled();
  });

  it('records SETTLEMENT_FAILURES_TOTAL with UNKNOWN when the error code is not in ApiErrorCode', async () => {
    const gameRound = makeGameRound();
    // First call (pre-tx validation) returns the round; second call (inside implementation) also returns it.
    mockDbContext.gameRoundRepository.get.mockResolvedValue(gameRound);
    // HTTP succeeds so _settleWithAggregator does not wrap anything.
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 10100,
      transaction_id: 'tx-win-1',
      round_id: 'round-123',
    });
    // DB update inside implementation() throws a plain Error (not BusinessLogicException),
    // which bubbles up through the base-class catch (clears metrics) and then hits the
    // outer catch in EndRoundCommand.execute(). Since it is not a BusinessLogicException,
    // rawCode = 'UNKNOWN'.
    mockDbContext.gameRoundRepository.update.mockRejectedValue(
      new Error('Raw DB failure'),
    );

    await expect(
      command.execute({ round_id: 'round-123', hash: 'test-hash' }),
    ).rejects.toThrow();

    expect(metricsCollector.record).toHaveBeenCalledWith(
      expect.objectContaining({
        name: MetricToken.SETTLEMENT_FAILURES_TOTAL,
        labels: expect.objectContaining({ error_code: 'UNKNOWN' }),
      }),
    );
    expect(metricsCollector.flush).toHaveBeenCalled();
  });
});
