import { Currency } from '@wtfstudios/common';
import { GameEventType, GameRoundStatus } from '@wtfstudios/game-client';

import { AuthenticateSessionQuery } from './authenticate-session.query';

describe('AuthenticateSessionQuery', () => {
  let query: AuthenticateSessionQuery;
  let mockSessionContext: {
    currency: Currency;
    gameId: string;
    playerId: string;
    merchantId: string;
    sessionId: string;
    betLimits: Record<string, { min: number; max: number }> | null;
    eventTypes: string[];
  };
  let mockGameRoundRepository: { getLatest: jest.Mock };
  let mockMathModelService: { getMultipliers: jest.Mock };

  beforeEach(() => {
    mockSessionContext = {
      currency: Currency.USD,
      gameId: 'game-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      sessionId: 'session-1',
      betLimits: null,
      eventTypes: [],
    };

    mockGameRoundRepository = { getLatest: jest.fn().mockResolvedValue(null) };

    mockMathModelService = {
      getMultipliers: jest.fn().mockReturnValue(null),
    };

    query = new AuthenticateSessionQuery(
      mockSessionContext as any,
      mockMathModelService as any,
    );

    (query as any)._dbContext = {
      gameRoundRepository: mockGameRoundRepository,
    };
  });

  it('should return currency and session_id', async () => {
    const result = await query.execute({ hash: 'test-hash' });

    expect(result).toEqual({
      currency: Currency.USD,
      session_id: 'session-1',
    });
  });

  it('should include bet_limits when present', async () => {
    mockSessionContext.betLimits = {
      LOW: { min: 0.1, max: 1000 },
      MEDIUM: { min: 0.1, max: 500 },
      HIGH: { min: 0.1, max: 200 },
    };

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.bet_limits).toEqual({
      LOW: { min: 0.1, max: 1000 },
      MEDIUM: { min: 0.1, max: 500 },
      HIGH: { min: 0.1, max: 200 },
    });
  });

  it('should omit bet_limits when null', async () => {
    mockSessionContext.betLimits = null;

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.bet_limits).toBeUndefined();
  });

  it('should omit bet_limits when empty object', async () => {
    mockSessionContext.betLimits = {};

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.bet_limits).toBeUndefined();
  });

  it('should include latest_round when a game round exists', async () => {
    mockGameRoundRepository.getLatest.mockResolvedValue({
      status: GameRoundStatus.WAGERED,
      gameRoundId: 'round-1',
      betAmount: 50,
      winAmount: 0,
      isRoundClosed: false,
    });

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.latest_round).toEqual({
      status: GameRoundStatus.WAGERED,
      round_id: 'round-1',
      bet_amount: 50,
      win_amount: 0,
      is_round_closed: false,
    });
  });

  it('should omit latest_round when no game round exists', async () => {
    const result = await query.execute({ hash: 'test-hash' });

    expect(result.latest_round).toBeUndefined();
  });

  it('should query game round with correct session params', async () => {
    await query.execute({ hash: 'test-hash' });

    expect(mockGameRoundRepository.getLatest).toHaveBeenCalledWith({
      currency: Currency.USD,
      gameId: 'game-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      sessionId: 'session-1',
    });
  });

  it('should include event_types when session has event types with known models', async () => {
    mockSessionContext.eventTypes = [GameEventType.FLUSH_EVENT];
    mockMathModelService.getMultipliers.mockReturnValue({
      LOW: [0.25, 0.5, 1, 2, 5, 10, 25, 50],
      MEDIUM: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100],
      HIGH: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250],
    });

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.event_types).toEqual({
      [GameEventType.FLUSH_EVENT]: {
        LOW: [0.25, 0.5, 1, 2, 5, 10, 25, 50],
        MEDIUM: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100],
        HIGH: [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250],
      },
    });
    expect(mockMathModelService.getMultipliers).toHaveBeenCalledWith(
      GameEventType.FLUSH_EVENT,
    );
  });

  it('should omit event_types when session has no event types', async () => {
    mockSessionContext.eventTypes = [];

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.event_types).toBeUndefined();
  });

  it('should skip unknown event types silently', async () => {
    mockSessionContext.eventTypes = [
      'UNKNOWN_EVENT',
      GameEventType.FLUSH_EVENT,
    ];
    mockMathModelService.getMultipliers
      .mockReturnValueOnce(null)
      .mockReturnValueOnce({
        LOW: [2, 5],
        MEDIUM: [3, 10],
        HIGH: [1, 25],
      });

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.event_types).toEqual({
      [GameEventType.FLUSH_EVENT]: {
        LOW: [2, 5],
        MEDIUM: [3, 10],
        HIGH: [1, 25],
      },
    });
  });

  it('should omit event_types when all event types are unknown', async () => {
    mockSessionContext.eventTypes = ['UNKNOWN_EVENT'];
    mockMathModelService.getMultipliers.mockReturnValue(null);

    const result = await query.execute({ hash: 'test-hash' });

    expect(result.event_types).toBeUndefined();
  });
});
