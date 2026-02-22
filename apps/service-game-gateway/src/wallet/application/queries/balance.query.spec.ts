import { ApiErrorCode, BusinessLogicException } from '@wtfstudios/common';

import { GetBalanceQuery } from './balance.query';

describe('GetBalanceQuery', () => {
  let query: GetBalanceQuery;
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
    };
    mockBalanceCache = {
      getBalance: jest.fn(),
      setBalance: jest.fn(),
      invalidate: jest.fn(),
    };

    query = new GetBalanceQuery(
      mockHttpService as any,
      mockConfigService as any,
      mockSessionContext as any,
      mockBalanceCache as any,
    );

    (query as any)._dbContext = {
      gameRoundRepository: {},
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };
  });

  it('should return cached balance on cache hit without calling aggregator', async () => {
    mockBalanceCache.getBalance.mockResolvedValue(5000);

    const result = await query.execute({ hash: 'test-hash' });

    expect(result).toEqual({ balance: 5000 });
    expect(mockBalanceCache.getBalance).toHaveBeenCalledWith(
      'player-1',
      'merchant-1',
      'USD',
    );
    expect(mockHttpService.post).not.toHaveBeenCalled();
  });

  it('should call aggregator on cache miss and populate cache', async () => {
    mockBalanceCache.getBalance.mockResolvedValue(null);
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 7500,
    });

    const result = await query.execute({ hash: 'test-hash' });

    expect(result).toEqual({ balance: 7500 });
    expect(mockHttpService.post).toHaveBeenCalledWith(aggregatorUrl, {
      action: 'BALANCE',
      session_id: 'session-1',
    });
    expect(mockBalanceCache.setBalance).toHaveBeenCalledWith(
      'player-1',
      'merchant-1',
      'USD',
      7500,
    );
  });

  it('should default balance to 0 when aggregator returns falsy balance', async () => {
    mockBalanceCache.getBalance.mockResolvedValue(null);
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      balance: 0,
    });

    const result = await query.execute({ hash: 'test-hash' });

    expect(result).toEqual({ balance: 0 });
    expect(mockBalanceCache.setBalance).toHaveBeenCalledWith(
      'player-1',
      'merchant-1',
      'USD',
      0,
    );
  });

  it('should throw when aggregator returns invalid response', async () => {
    mockBalanceCache.getBalance.mockResolvedValue(null);
    mockHttpService.post.mockResolvedValue(null);

    await expect(query.execute({ hash: 'test-hash' })).rejects.toThrow(
      BusinessLogicException,
    );
    expect(mockBalanceCache.setBalance).not.toHaveBeenCalled();
  });

  it('should throw when aggregator returns error status', async () => {
    mockBalanceCache.getBalance.mockResolvedValue(null);
    mockHttpService.post.mockResolvedValue({
      status: 'error',
      error_code: 'INSUFFICIENT_FUNDS',
      error_description: 'Not enough balance',
    });

    await expect(query.execute({ hash: 'test-hash' })).rejects.toThrow(
      BusinessLogicException,
    );
    expect(mockBalanceCache.setBalance).not.toHaveBeenCalled();
  });

  it('should throw when aggregator returns error_code without error status', async () => {
    mockBalanceCache.getBalance.mockResolvedValue(null);
    mockHttpService.post.mockResolvedValue({
      status: 'success',
      error_code: 'SOME_ERROR',
    });

    await expect(query.execute({ hash: 'test-hash' })).rejects.toThrow(
      BusinessLogicException,
    );
  });

  it('should wrap HTTP failure in BusinessLogicException', async () => {
    mockBalanceCache.getBalance.mockResolvedValue(null);
    mockHttpService.post.mockRejectedValue(new Error('Network error'));

    await expect(query.execute({ hash: 'test-hash' })).rejects.toThrow(
      BusinessLogicException,
    );
  });

  it('should re-throw BusinessLogicException as-is', async () => {
    mockBalanceCache.getBalance.mockResolvedValue(null);
    const ble = new BusinessLogicException(
      ApiErrorCode.INTERNAL_SERVICE_ERROR,
      'test error',
      'details',
    );
    mockHttpService.post.mockRejectedValue(ble);

    await expect(query.execute({ hash: 'test-hash' })).rejects.toBe(ble);
  });
});
