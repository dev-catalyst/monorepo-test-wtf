import { ConflictException } from '@nestjs/common';

import { ShutdownLevel } from '@wtfstudios/common';

import { Shutdown } from '../../domain/entities/shutdown.entity';
import { TriggerShutdownCommand } from './trigger-shutdown.command';

describe('TriggerShutdownCommand', () => {
  let command: TriggerShutdownCommand;
  let dbContext: any;
  let eventDispatcher: any;
  let auditService: any;
  let transactionHandler: any;

  beforeEach(() => {
    dbContext = {
      shutdownRepository: {
        findActive: jest.fn(),
        create: jest.fn(),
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

    transactionHandler = {
      handlePendingTransactions: jest.fn().mockResolvedValue({
        found: 0,
        refunded: 0,
        completed: 0,
        errors: [],
      }),
    };

    command = new TriggerShutdownCommand(auditService, transactionHandler);
    (command as any)._dbContext = dbContext;
    (command as any)._eventDispatcher = eventDispatcher;
  });

  describe('successful trigger', () => {
    it('creates a SYSTEM level shutdown and returns result', async () => {
      const created = new Shutdown({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        isActive: true,
        reason: 'maintenance',
      });

      dbContext.shutdownRepository.findActive.mockResolvedValue(null);
      dbContext.shutdownRepository.create.mockResolvedValue(created);

      const result = await command.execute({
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
      });

      expect(dbContext.shutdownRepository.findActive).toHaveBeenCalledWith(
        ShutdownLevel.SYSTEM,
        undefined,
        undefined,
      );
      expect(dbContext.shutdownRepository.create).toHaveBeenCalledTimes(1);
      expect(eventDispatcher.register).toHaveBeenCalledTimes(1);
      expect(
        transactionHandler.handlePendingTransactions,
      ).not.toHaveBeenCalled();
      expect(result).toEqual({
        id: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
      });
    });

    it('creates a GAME level shutdown with game_id', async () => {
      const created = new Shutdown({
        shutdownId: 'sd-2',
        level: ShutdownLevel.GAME,
        gameId: 'game-1',
        isActive: true,
        reason: 'game issue',
      });

      dbContext.shutdownRepository.findActive.mockResolvedValue(null);
      dbContext.shutdownRepository.create.mockResolvedValue(created);

      const result = await command.execute({
        level: ShutdownLevel.GAME,
        game_id: 'game-1',
        reason: 'game issue',
      });

      expect(dbContext.shutdownRepository.findActive).toHaveBeenCalledWith(
        ShutdownLevel.GAME,
        'game-1',
        undefined,
      );
      expect(
        transactionHandler.handlePendingTransactions,
      ).not.toHaveBeenCalled();
      expect(result).toEqual({
        id: 'sd-2',
        level: ShutdownLevel.GAME,
        reason: 'game issue',
      });
    });

    it('creates a GAME_MERCHANT level shutdown with both IDs', async () => {
      const created = new Shutdown({
        shutdownId: 'sd-3',
        level: ShutdownLevel.GAME_MERCHANT,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        isActive: true,
        reason: 'specific issue',
      });

      dbContext.shutdownRepository.findActive.mockResolvedValue(null);
      dbContext.shutdownRepository.create.mockResolvedValue(created);

      const result = await command.execute({
        level: ShutdownLevel.GAME_MERCHANT,
        game_id: 'game-1',
        merchant_id: 'merchant-1',
        reason: 'specific issue',
      });

      expect(dbContext.shutdownRepository.findActive).toHaveBeenCalledWith(
        ShutdownLevel.GAME_MERCHANT,
        'game-1',
        'merchant-1',
      );
      expect(
        transactionHandler.handlePendingTransactions,
      ).not.toHaveBeenCalled();
      expect(result).toEqual({
        id: 'sd-3',
        level: ShutdownLevel.GAME_MERCHANT,
        reason: 'specific issue',
      });
    });
  });

  describe('conflict', () => {
    it('throws ConflictException when an active shutdown already exists', async () => {
      const existing = new Shutdown({
        shutdownId: 'sd-existing',
        level: ShutdownLevel.SYSTEM,
        isActive: true,
        reason: 'already active',
      });

      dbContext.shutdownRepository.findActive.mockResolvedValue(existing);

      await expect(
        command.execute({
          level: ShutdownLevel.SYSTEM,
          reason: 'new attempt',
        }),
      ).rejects.toThrow(ConflictException);

      expect(dbContext.shutdownRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('refundPendingBets flag', () => {
    it('refunds pending transactions when refundPendingBets is true', async () => {
      const created = new Shutdown({
        shutdownId: 'sd-4',
        level: ShutdownLevel.SYSTEM,
        isActive: true,
        reason: 'maintenance',
      });

      dbContext.shutdownRepository.findActive.mockResolvedValue(null);
      dbContext.shutdownRepository.create.mockResolvedValue(created);

      const result = await command.execute({
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
        refundPendingBets: true,
      });

      expect(transactionHandler.handlePendingTransactions).toHaveBeenCalledWith(
        'sd-4',
        ShutdownLevel.SYSTEM,
        undefined,
        undefined,
        true,
      );

      expect(result).toEqual({
        id: 'sd-4',
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
        pendingTransactions: {
          found: 0,
          refunded: 0,
          completed: 0,
          errors: [],
        },
      });
    });

    it('skips pending transaction handling when refundPendingBets is false', async () => {
      const created = new Shutdown({
        shutdownId: 'sd-5',
        level: ShutdownLevel.SYSTEM,
        isActive: true,
        reason: 'maintenance',
      });

      dbContext.shutdownRepository.findActive.mockResolvedValue(null);
      dbContext.shutdownRepository.create.mockResolvedValue(created);

      const result = await command.execute({
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
        refundPendingBets: false,
      });

      expect(
        transactionHandler.handlePendingTransactions,
      ).not.toHaveBeenCalled();

      expect(result).toEqual({
        id: 'sd-5',
        level: ShutdownLevel.SYSTEM,
        reason: 'maintenance',
      });
      expect(result.pendingTransactions).toBeUndefined();
    });
  });

  describe('transaction behavior', () => {
    it('rolls back transaction on error and does not dispatch events', async () => {
      dbContext.shutdownRepository.findActive.mockResolvedValue(null);
      dbContext.shutdownRepository.create.mockRejectedValue(
        new Error('db error'),
      );

      await expect(
        command.execute({
          level: ShutdownLevel.SYSTEM,
          reason: 'maintenance',
        }),
      ).rejects.toThrow('db error');

      expect(dbContext.rollbackTransaction).toHaveBeenCalled();
      expect(eventDispatcher.dispatchEvents).not.toHaveBeenCalled();
    });
  });
});
