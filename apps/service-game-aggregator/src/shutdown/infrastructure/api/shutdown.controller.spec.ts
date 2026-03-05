import { ShutdownLevel } from '@wtfstudios/common';

import { ShutdownController } from './shutdown.controller';

describe('ShutdownController', () => {
  let controller: ShutdownController;
  let triggerCommand: any;
  let liftCommand: any;
  let getStatusQuery: any;
  let getActiveQuery: any;
  let getHistoryQuery: any;
  let getReportQuery: any;

  beforeEach(() => {
    triggerCommand = { execute: jest.fn() };
    liftCommand = { execute: jest.fn() };
    getStatusQuery = { execute: jest.fn() };
    getActiveQuery = { execute: jest.fn() };
    getHistoryQuery = { execute: jest.fn() };
    getReportQuery = { execute: jest.fn() };

    controller = new ShutdownController(
      triggerCommand,
      liftCommand,
      getStatusQuery,
      getActiveQuery,
      getHistoryQuery,
      getReportQuery,
    );
  });

  describe('triggerShutdown', () => {
    it('delegates to triggerShutdownCommand without refundPendingBets when param is absent', async () => {
      const input = {
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
      };
      const expected = {
        id: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
      };
      triggerCommand.execute.mockResolvedValue(expected);

      // No query param — refundPendingBets is omitted from the execute call
      const result = await controller.triggerShutdown(input as any);

      expect(triggerCommand.execute).toHaveBeenCalledWith(input);
      expect(result).toEqual(expected);
    });

    it('preserves body refundPendingBets=true when query param is absent', async () => {
      const input = {
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
        refundPendingBets: true,
      };
      triggerCommand.execute.mockResolvedValue({ id: 'sd-2', ...input });

      await controller.triggerShutdown(input as any);

      // Body value must not be silently dropped or overridden
      expect(triggerCommand.execute).toHaveBeenCalledWith(input);
    });

    it('query param "true" overrides body refundPendingBets=false', async () => {
      const input = {
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
        refundPendingBets: false,
      };
      triggerCommand.execute.mockResolvedValue({ id: 'sd-3', ...input });

      await controller.triggerShutdown(input as any, 'true');

      expect(triggerCommand.execute).toHaveBeenCalledWith({
        ...input,
        refundPendingBets: true,
      });
    });

    it('query param "false" overrides body refundPendingBets=true', async () => {
      const input = {
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
        refundPendingBets: true,
      };
      triggerCommand.execute.mockResolvedValue({ id: 'sd-4', ...input });

      await controller.triggerShutdown(input as any, 'false');

      expect(triggerCommand.execute).toHaveBeenCalledWith({
        ...input,
        refundPendingBets: false,
      });
    });
  });

  describe('liftShutdown', () => {
    it('delegates to liftCommand and returns its result', async () => {
      const input = { level: ShutdownLevel.SYSTEM };
      const expected = {
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        isActive: false,
        reason: 'maintenance',
      };
      liftCommand.execute.mockResolvedValue(expected);

      const result = await controller.liftShutdown(input as any);

      expect(liftCommand.execute).toHaveBeenCalledWith(input);
      expect(result).toEqual(expected);
    });
  });

  describe('getStatus', () => {
    it('delegates to getStatusQuery and returns its result', async () => {
      const input = { gameId: 'game-1', merchantId: 'merchant-1' };
      const expected = { isShutdown: false };
      getStatusQuery.execute.mockResolvedValue(expected);

      const result = await controller.getStatus(input as any);

      expect(getStatusQuery.execute).toHaveBeenCalledWith(input);
      expect(result).toEqual(expected);
    });
  });

  describe('getActiveShutdowns', () => {
    it('delegates to getActiveQuery and returns its result', async () => {
      const expected = [
        { shutdownId: 'sd-1', level: ShutdownLevel.SYSTEM, isActive: true },
      ];
      getActiveQuery.execute.mockResolvedValue(expected);

      const result = await controller.getActiveShutdowns();

      expect(getActiveQuery.execute).toHaveBeenCalled();
      expect(result).toEqual(expected);
    });
  });

  describe('getHistory', () => {
    it('delegates to getHistoryQuery and returns its result', async () => {
      const input = { level: ShutdownLevel.SYSTEM };
      const expected = [
        { shutdownId: 'sd-1', level: ShutdownLevel.SYSTEM, isActive: false },
      ];
      getHistoryQuery.execute.mockResolvedValue(expected);

      const result = await controller.getHistory(input as any);

      expect(getHistoryQuery.execute).toHaveBeenCalledWith(input);
      expect(result).toEqual(expected);
    });
  });
});
