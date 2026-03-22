import { Currency } from '@wtfstudios/common';

import { GameRoundStatus } from '../../../game-round/domain/enums/game-round.enum';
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
  };
  let mockGameRoundRepository: { getLatest: jest.Mock };

  beforeEach(() => {
    mockSessionContext = {
      currency: Currency.USD,
      gameId: 'game-1',
      playerId: 'player-1',
      merchantId: 'merchant-1',
      sessionId: 'session-1',
      betLimits: null,
    };

    mockGameRoundRepository = { getLatest: jest.fn().mockResolvedValue(null) };

    query = new AuthenticateSessionQuery(mockSessionContext as any);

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
});
