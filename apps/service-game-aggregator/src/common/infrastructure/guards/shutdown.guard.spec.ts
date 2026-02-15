import { EmergencyShutdownException, ShutdownLevel } from '@wtfstudios/common';

import { ShutdownGuard } from './shutdown.guard';

describe('ShutdownGuard', () => {
  let guard: ShutdownGuard;
  let shutdownCacheService: { isShutdown: jest.Mock };

  beforeEach(() => {
    shutdownCacheService = { isShutdown: jest.fn() };
    guard = new ShutdownGuard(shutdownCacheService as any);
  });

  function createContext(
    overrides: {
      body?: Record<string, unknown>;
      params?: Record<string, unknown>;
      query?: Record<string, unknown>;
      headers?: Record<string, unknown>;
      merchant?: { merchantId: string };
    } = {},
  ): any {
    const request: any = {
      body: overrides.body ?? {},
      params: overrides.params ?? {},
      query: overrides.query ?? {},
      headers: overrides.headers ?? {},
    };
    if (overrides.merchant) {
      request.merchant = overrides.merchant;
    }
    return {
      switchToHttp: () => ({ getRequest: () => request }),
    };
  }

  describe('allowed actions during shutdown', () => {
    it.each(['WIN', 'REFUND', 'BALANCE'])(
      'allows %s action even when shutdown is active',
      async (action) => {
        const context = createContext({
          body: { action, game_id: 'game-1' },
          merchant: { merchantId: 'merchant-1' },
        });

        const result = await guard.canActivate(context);

        expect(result).toBe(true);
        expect(shutdownCacheService.isShutdown).not.toHaveBeenCalled();
      },
    );

    it.each(['win', 'refund', 'balance'])(
      'allows lowercase %s action (not BET)',
      async (action) => {
        const context = createContext({
          body: { action, game_id: 'game-1' },
          merchant: { merchantId: 'merchant-1' },
        });

        const result = await guard.canActivate(context);

        expect(result).toBe(true);
        expect(shutdownCacheService.isShutdown).not.toHaveBeenCalled();
      },
    );
  });

  describe('blocked actions during shutdown', () => {
    it('throws EmergencyShutdownException for BET when shutdown is active', async () => {
      shutdownCacheService.isShutdown.mockResolvedValue({
        isShutdown: true,
        level: ShutdownLevel.SYSTEM,
        reason: 'Critical maintenance',
      });

      const context = createContext({
        body: { action: 'BET', game_id: 'game-1' },
        merchant: { merchantId: 'merchant-1' },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        EmergencyShutdownException,
      );
    });

    it('allows BET when shutdown is not active', async () => {
      shutdownCacheService.isShutdown.mockResolvedValue({
        isShutdown: false,
      });

      const context = createContext({
        body: { action: 'BET', game_id: 'game-1' },
        merchant: { merchantId: 'merchant-1' },
      });

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
    });

    it('blocks lowercase "bet" during shutdown (case-insensitive)', async () => {
      shutdownCacheService.isShutdown.mockResolvedValue({
        isShutdown: true,
        level: ShutdownLevel.SYSTEM,
        reason: 'Critical maintenance',
      });

      const context = createContext({
        body: { action: 'bet', game_id: 'game-1' },
        merchant: { merchantId: 'merchant-1' },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        EmergencyShutdownException,
      );
    });

    it('blocks mixed case "Bet" during shutdown (case-insensitive)', async () => {
      shutdownCacheService.isShutdown.mockResolvedValue({
        isShutdown: true,
        level: ShutdownLevel.SYSTEM,
        reason: 'Critical maintenance',
      });

      const context = createContext({
        body: { action: 'Bet', game_id: 'game-1' },
        merchant: { merchantId: 'merchant-1' },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        EmergencyShutdownException,
      );
    });

    it('allows non-string action values', async () => {
      const context = createContext({
        body: { action: 123, game_id: 'game-1' },
        merchant: { merchantId: 'merchant-1' },
      });

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(shutdownCacheService.isShutdown).not.toHaveBeenCalled();
    });

    it('allows request with no action when shutdown is not active', async () => {
      shutdownCacheService.isShutdown.mockResolvedValue({
        isShutdown: false,
      });

      const context = createContext({
        body: { id: 'game-1' },
        headers: { 'x-merchant-id': 'merchant-1' },
      });

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
    });
  });

  describe('partial context (fail closed for SYSTEM shutdown)', () => {
    it('blocks BET during SYSTEM shutdown even when gameId is missing', async () => {
      shutdownCacheService.isShutdown.mockResolvedValue({
        isShutdown: true,
        level: ShutdownLevel.SYSTEM,
        reason: 'System maintenance',
      });

      const context = createContext({
        body: { action: 'BET' },
        merchant: { merchantId: 'merchant-1' },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        EmergencyShutdownException,
      );
      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        undefined,
        'merchant-1',
      );
    });

    it('blocks BET during SYSTEM shutdown even when merchantId is missing', async () => {
      shutdownCacheService.isShutdown.mockResolvedValue({
        isShutdown: true,
        level: ShutdownLevel.SYSTEM,
        reason: 'System maintenance',
      });

      const context = createContext({
        body: { action: 'BET', game_id: 'game-1' },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        EmergencyShutdownException,
      );
      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        'game-1',
        undefined,
      );
    });

    it('blocks when both gameId and merchantId are missing during SYSTEM shutdown', async () => {
      shutdownCacheService.isShutdown.mockResolvedValue({
        isShutdown: true,
        level: ShutdownLevel.SYSTEM,
        reason: 'System maintenance',
      });

      const context = createContext({
        body: { action: 'BET' },
      });

      await expect(guard.canActivate(context)).rejects.toThrow(
        EmergencyShutdownException,
      );
      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        undefined,
        undefined,
      );
    });

    it('allows BET with partial context when no shutdown is active', async () => {
      shutdownCacheService.isShutdown.mockResolvedValue({
        isShutdown: false,
      });

      const context = createContext({
        body: { action: 'BET' },
        merchant: { merchantId: 'merchant-1' },
      });

      const result = await guard.canActivate(context);

      expect(result).toBe(true);
    });
  });

  describe('gameId extraction', () => {
    beforeEach(() => {
      shutdownCacheService.isShutdown.mockResolvedValue({ isShutdown: false });
    });

    it('extracts gameId from body.game_id', async () => {
      const context = createContext({
        body: { action: 'BET', game_id: 'game-from-body' },
        merchant: { merchantId: 'merchant-1' },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        'game-from-body',
        'merchant-1',
      );
    });

    it('extracts gameId from body.id', async () => {
      const context = createContext({
        body: { action: 'BET', id: 'game-from-id' },
        merchant: { merchantId: 'merchant-1' },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        'game-from-id',
        'merchant-1',
      );
    });

    it('extracts gameId from params.gameId', async () => {
      const context = createContext({
        body: { action: 'BET' },
        params: { gameId: 'game-from-params' },
        merchant: { merchantId: 'merchant-1' },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        'game-from-params',
        'merchant-1',
      );
    });

    it('extracts gameId from query.game_id', async () => {
      const context = createContext({
        body: { action: 'BET' },
        query: { game_id: 'game-from-query' },
        merchant: { merchantId: 'merchant-1' },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        'game-from-query',
        'merchant-1',
      );
    });
  });

  describe('merchantId extraction', () => {
    beforeEach(() => {
      shutdownCacheService.isShutdown.mockResolvedValue({ isShutdown: false });
    });

    it('extracts merchantId from request.merchant', async () => {
      const context = createContext({
        body: { action: 'BET', game_id: 'game-1' },
        merchant: { merchantId: 'merchant-from-obj' },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        'game-1',
        'merchant-from-obj',
      );
    });

    it('extracts merchantId from x-merchant-id header', async () => {
      const context = createContext({
        body: { action: 'BET', game_id: 'game-1' },
        headers: { 'x-merchant-id': 'merchant-from-header' },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        'game-1',
        'merchant-from-header',
      );
    });
  });

  describe('non-string value validation', () => {
    beforeEach(() => {
      shutdownCacheService.isShutdown.mockResolvedValue({ isShutdown: false });
    });

    it('treats non-string gameId as undefined', async () => {
      const context = createContext({
        body: { action: 'BET', game_id: 123 },
        merchant: { merchantId: 'merchant-1' },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        undefined,
        'merchant-1',
      );
    });

    it('treats object gameId as undefined', async () => {
      const context = createContext({
        body: { action: 'BET', game_id: { id: 'game-1' } },
        merchant: { merchantId: 'merchant-1' },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        undefined,
        'merchant-1',
      );
    });

    it('treats array gameId as undefined', async () => {
      const context = createContext({
        body: { action: 'BET', game_id: ['game-1', 'game-2'] },
        merchant: { merchantId: 'merchant-1' },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        undefined,
        'merchant-1',
      );
    });

    it('treats non-string merchantId as undefined', async () => {
      const context = createContext({
        body: { action: 'BET', game_id: 'game-1' },
        merchant: { merchantId: 456 as any },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        'game-1',
        undefined,
      );
    });

    it('treats object merchantId as undefined', async () => {
      const context = createContext({
        body: { action: 'BET', game_id: 'game-1' },
        merchant: { merchantId: { id: 'merchant-1' } as any },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        'game-1',
        undefined,
      );
    });

    it('handles both non-string gameId and merchantId', async () => {
      const context = createContext({
        body: { action: 'BET', game_id: 123 },
        merchant: { merchantId: 456 as any },
      });

      await guard.canActivate(context);

      expect(shutdownCacheService.isShutdown).toHaveBeenCalledWith(
        undefined,
        undefined,
      );
    });
  });
});
