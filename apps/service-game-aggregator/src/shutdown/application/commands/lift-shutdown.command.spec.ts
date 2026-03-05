import { NotFoundException } from '@nestjs/common';

import { ShutdownLevel } from '@wtfstudios/common';

import { Shutdown } from '../../domain/entities/shutdown.entity';
import { LiftShutdownCommand } from './lift-shutdown.command';

describe('LiftShutdownCommand', () => {
  let command: LiftShutdownCommand;
  let dbContext: any;
  let eventDispatcher: any;
  let auditService: any;

  beforeEach(() => {
    dbContext = {
      shutdownRepository: {
        findActive: jest.fn(),
        lift: jest.fn(),
      },
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
    };

    eventDispatcher = {
      register: jest.fn(),
      dispatchEvents: jest.fn(),
    };

    auditService = {
      logAction: jest.fn().mockResolvedValue(undefined),
      recordBlockedTransaction: jest.fn().mockResolvedValue(undefined),
      recordRefundedTransaction: jest.fn().mockResolvedValue(undefined),
    };

    command = new LiftShutdownCommand(auditService);
    (command as any)._dbContext = dbContext;
    (command as any)._eventDispatcher = eventDispatcher;
  });

  describe('successful lift', () => {
    it('finds active shutdown, lifts it, registers event, and returns output', async () => {
      const active = new Shutdown({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        isActive: true,
        reason: 'maintenance',
      });

      const lifted = new Shutdown({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        isActive: false,
        reason: 'maintenance',
      });

      dbContext.shutdownRepository.findActive.mockResolvedValue(active);
      dbContext.shutdownRepository.lift.mockResolvedValue(lifted);

      const result = await command.execute({
        level: ShutdownLevel.SYSTEM,
      });

      expect(dbContext.shutdownRepository.findActive).toHaveBeenCalledWith(
        ShutdownLevel.SYSTEM,
        undefined,
        undefined,
      );
      expect(dbContext.shutdownRepository.lift).toHaveBeenCalledWith('sd-1');
      expect(eventDispatcher.register).toHaveBeenCalledTimes(1);
      expect(result).toEqual({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        gameId: undefined,
        merchantId: undefined,
        isActive: false,
        reason: 'maintenance',
      });
    });

    it('lifts a GAME_MERCHANT level shutdown with both IDs', async () => {
      const active = new Shutdown({
        shutdownId: 'sd-2',
        level: ShutdownLevel.GAME_MERCHANT,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        isActive: true,
        reason: 'specific issue',
      });

      const lifted = new Shutdown({
        shutdownId: 'sd-2',
        level: ShutdownLevel.GAME_MERCHANT,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        isActive: false,
        reason: 'specific issue',
      });

      dbContext.shutdownRepository.findActive.mockResolvedValue(active);
      dbContext.shutdownRepository.lift.mockResolvedValue(lifted);

      const result = await command.execute({
        level: ShutdownLevel.GAME_MERCHANT,
        gameId: 'game-1',
        merchantId: 'merchant-1',
      });

      expect(dbContext.shutdownRepository.findActive).toHaveBeenCalledWith(
        ShutdownLevel.GAME_MERCHANT,
        'game-1',
        'merchant-1',
      );
      expect(result.gameId).toBe('game-1');
      expect(result.merchantId).toBe('merchant-1');
    });
  });

  describe('not found', () => {
    it('throws NotFoundException when no active shutdown exists', async () => {
      dbContext.shutdownRepository.findActive.mockResolvedValue(null);

      await expect(
        command.execute({ level: ShutdownLevel.SYSTEM }),
      ).rejects.toThrow(NotFoundException);

      expect(dbContext.shutdownRepository.lift).not.toHaveBeenCalled();
    });
  });

  describe('transaction behavior', () => {
    it('rolls back and re-throws when lift fails', async () => {
      const active = new Shutdown({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        isActive: true,
        reason: 'maintenance',
      });

      dbContext.shutdownRepository.findActive.mockResolvedValue(active);
      dbContext.shutdownRepository.lift.mockRejectedValue(
        new Error('db error'),
      );

      await expect(
        command.execute({ level: ShutdownLevel.SYSTEM }),
      ).rejects.toThrow('db error');

      expect(dbContext.rollbackTransaction).toHaveBeenCalled();
      expect(eventDispatcher.dispatchEvents).not.toHaveBeenCalled();
    });
  });
});
