import { BadRequestException } from '@nestjs/common';

import { GameSessionController } from './game-session.controller';

describe('GameSessionController', () => {
  let controller: GameSessionController;
  let invalidateCommand: any;
  let closeAllCommand: any;

  beforeEach(() => {
    invalidateCommand = { execute: jest.fn() };
    closeAllCommand = { execute: jest.fn() };

    controller = new GameSessionController(invalidateCommand, closeAllCommand);
  });

  describe('invalidateSession', () => {
    it('delegates to invalidateSessionCommand with sessionId and body', async () => {
      const expected = { success: true };
      invalidateCommand.execute.mockResolvedValue(expected);

      const result = await controller.invalidateSession('session-1', {
        reason: 'MERCHANT_REQUEST' as any,
        notes: 'test',
      });

      expect(invalidateCommand.execute).toHaveBeenCalledWith({
        sessionId: 'session-1',
        reason: 'MERCHANT_REQUEST',
        notes: 'test',
      });
      expect(result).toEqual(expected);
    });
  });

  describe('closeAllPlayerSessions', () => {
    it('delegates to closeAllPlayerSessionsCommand and returns result', async () => {
      const expected = { closed_count: 3 };
      closeAllCommand.execute.mockResolvedValue(expected);

      const result = await controller.closeAllPlayerSessions(
        'player-1',
        'merchant-1',
      );

      expect(closeAllCommand.execute).toHaveBeenCalledWith({
        playerId: 'player-1',
        merchantId: 'merchant-1',
      });
      expect(result).toEqual(expected);
    });

    it('throws BadRequestException when merchant_id is missing', async () => {
      await expect(
        controller.closeAllPlayerSessions('player-1', undefined as any),
      ).rejects.toThrow(BadRequestException);

      expect(closeAllCommand.execute).not.toHaveBeenCalled();
    });

    it('throws BadRequestException when merchant_id is empty string', async () => {
      await expect(
        controller.closeAllPlayerSessions('player-1', ''),
      ).rejects.toThrow(BadRequestException);

      expect(closeAllCommand.execute).not.toHaveBeenCalled();
    });
  });
});
