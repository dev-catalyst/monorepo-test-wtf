import { ShutdownLevel } from '@wtfstudios/common';

import { ShutdownControllerKafka } from './shutdown.controller.kafka';

describe('ShutdownControllerKafka', () => {
  let controller: ShutdownControllerKafka;

  beforeEach(() => {
    controller = new ShutdownControllerKafka();
  });

  describe('handleShutdownInitialized', () => {
    it('should log warning for shutdown initialized event', () => {
      const loggerSpy = jest.spyOn(controller['logger'], 'warn');

      controller.handleShutdownInitialized({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        reason: 'emergency maintenance',
      });

      expect(loggerSpy).toHaveBeenCalledWith(
        'Shutdown initialized: level=SYSTEM, reason=emergency maintenance',
      );
    });
  });

  describe('handleShutdownLifted', () => {
    it('should log info for shutdown lifted event', () => {
      const loggerSpy = jest.spyOn(controller['logger'], 'log');

      controller.handleShutdownLifted({
        shutdownId: 'sd-1',
        level: ShutdownLevel.GAME,
        gameId: 'game-1',
        reason: 'resolved',
      });

      expect(loggerSpy).toHaveBeenCalledWith(
        'Shutdown lifted: level=GAME, reason=resolved',
      );
    });
  });
});
