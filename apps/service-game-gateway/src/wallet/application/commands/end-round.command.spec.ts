import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';

import { GameRound } from '../../../game-round/domain/entities/game-round.entity';
import { GameRoundStatus } from '../../../game-round/domain/enums/game-round.enum';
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
  };
  let mockBalanceCache: {
    getBalance: jest.Mock;
    setBalance: jest.Mock;
    invalidate: jest.Mock;
  };
  let mockDbContext: {
    gameRoundRepository: { get: jest.Mock; update: jest.Mock };
    startTransaction: jest.Mock;
    commitTransaction: jest.Mock;
    rollbackTransaction: jest.Mock;
  };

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
    };
    mockBalanceCache = {
      getBalance: jest.fn(),
      setBalance: jest.fn(),
      invalidate: jest.fn(),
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

    command = new EndRoundCommand(
      mockHttpService as any,
      mockConfigService as any,
      mockSessionContext as any,
      mockBalanceCache as any,
    );

    (command as any)._dbContext = mockDbContext;
    (command as any)._eventDispatcher = { dispatchEvents: jest.fn() };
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
});
