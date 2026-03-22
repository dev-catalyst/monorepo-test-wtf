import { Currency } from '@wtfstudios/common';

import { SessionContext, SessionParams } from './session-context.service';

describe('SessionContext', () => {
  let service: SessionContext;
  let mockCls: { get: jest.Mock; set: jest.Mock };

  const sessionParams: SessionParams = {
    currency: Currency.USD,
    game_id: 'game-1',
    player_id: 'player-1',
    merchant_id: 'merchant-1',
    session_id: 'session-1',
  };

  beforeEach(() => {
    mockCls = { get: jest.fn(), set: jest.fn() };
    service = new SessionContext(mockCls as any);
  });

  describe('setSessionParams', () => {
    it('should store params in CLS context', () => {
      service.setSessionParams(sessionParams);

      expect(mockCls.set).toHaveBeenCalledWith('sessionParams', sessionParams);
    });
  });

  describe('getSessionParams', () => {
    it('should return params from CLS context', () => {
      mockCls.get.mockReturnValue(sessionParams);

      expect(service.getSessionParams()).toEqual(sessionParams);
    });

    it('should throw when params not set', () => {
      mockCls.get.mockReturnValue(undefined);

      expect(() => service.getSessionParams()).toThrow(
        'Session params not found in CLS context',
      );
    });
  });

  describe('getters', () => {
    beforeEach(() => {
      mockCls.get.mockReturnValue(sessionParams);
    });

    it('should return currency', () => {
      expect(service.currency).toBe(Currency.USD);
    });

    it('should return gameId', () => {
      expect(service.gameId).toBe('game-1');
    });

    it('should return playerId', () => {
      expect(service.playerId).toBe('player-1');
    });

    it('should return merchantId', () => {
      expect(service.merchantId).toBe('merchant-1');
    });

    it('should return sessionId', () => {
      expect(service.sessionId).toBe('session-1');
    });
  });

  describe('betLimits', () => {
    it('should return bet_limits when present', () => {
      const limits = {
        LOW: { min: 0.1, max: 1000 },
        MEDIUM: { min: 0.1, max: 500 },
        HIGH: { min: 0.1, max: 200 },
      };
      mockCls.get.mockReturnValue({ ...sessionParams, bet_limits: limits });

      expect(service.betLimits).toEqual(limits);
    });

    it('should return null when bet_limits is undefined', () => {
      mockCls.get.mockReturnValue(sessionParams);

      expect(service.betLimits).toBeNull();
    });
  });
});
