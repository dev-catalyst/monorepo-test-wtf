import { ShutdownLevel } from '../../domain/enums/shutdown-level.enum';
import { ShutdownControllerKafka } from './shutdown.controller.kafka';

describe('ShutdownControllerKafka', () => {
  let controller: ShutdownControllerKafka;
  let setShutdownCacheCommand: any;
  let clearShutdownCacheCommand: any;

  beforeEach(() => {
    setShutdownCacheCommand = { execute: jest.fn() };
    clearShutdownCacheCommand = { execute: jest.fn() };

    controller = new ShutdownControllerKafka(
      setShutdownCacheCommand,
      clearShutdownCacheCommand,
    );
  });

  describe('handleShutdownInitialized', () => {
    it('delegates to setShutdownCacheCommand.execute with the payload', async () => {
      const payload = {
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        reason: 'maintenance',
      };

      await controller.handleShutdownInitialized(payload);

      expect(setShutdownCacheCommand.execute).toHaveBeenCalledWith(payload);
    });
  });

  describe('handleShutdownLifted', () => {
    it('delegates to clearShutdownCacheCommand.execute with the payload', async () => {
      const payload = {
        shutdownId: 'sd-1',
        level: ShutdownLevel.GAME,
        gameId: 'game-1',
        merchantId: undefined,
        reason: 'resolved',
      };

      await controller.handleShutdownLifted(payload);

      expect(clearShutdownCacheCommand.execute).toHaveBeenCalledWith(payload);
    });
  });
});
