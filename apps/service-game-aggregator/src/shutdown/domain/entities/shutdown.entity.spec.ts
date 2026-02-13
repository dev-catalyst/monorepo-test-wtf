import { EventType } from '../../../common/domain/event.interface';
import { ShutdownLevel } from '../enums/shutdown-level.enum';
import { ShutdownInitEvent } from '../events/shutdown-init.event';
import { ShutdownLiftedEvent } from '../events/shutdown-lifted.event';
import { Shutdown } from './shutdown.entity';

describe('Shutdown', () => {
  const baseProps = {
    shutdownId: 'sd-1',
    level: ShutdownLevel.SYSTEM,
    gameId: 'game-1',
    merchantId: 'merchant-1',
    isActive: true,
    reason: 'maintenance',
  };

  describe('initializeShutdown', () => {
    it('registers a ShutdownInitEvent with correct payload', () => {
      const shutdown = new Shutdown(baseProps);
      const eventDispatcher = { register: jest.fn() };

      shutdown.initializeShutdown(eventDispatcher as any);

      expect(eventDispatcher.register).toHaveBeenCalledTimes(1);
      const event = eventDispatcher.register.mock.calls[0][0];
      expect(event).toBeInstanceOf(ShutdownInitEvent);
      expect(event.eventType).toBe(EventType.SHUTDOWN_INITIALIZED);
      expect(event.payload).toEqual({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        reason: 'maintenance',
      });
    });
  });

  describe('liftShutdown', () => {
    it('registers a ShutdownLiftedEvent with correct payload', () => {
      const shutdown = new Shutdown(baseProps);
      const eventDispatcher = { register: jest.fn() };

      shutdown.liftShutdown(eventDispatcher as any);

      expect(eventDispatcher.register).toHaveBeenCalledTimes(1);
      const event = eventDispatcher.register.mock.calls[0][0];
      expect(event).toBeInstanceOf(ShutdownLiftedEvent);
      expect(event.eventType).toBe(EventType.SHUTDOWN_LIFTED);
      expect(event.payload).toEqual({
        shutdownId: 'sd-1',
        level: ShutdownLevel.SYSTEM,
        gameId: 'game-1',
        merchantId: 'merchant-1',
        reason: 'maintenance',
      });
    });
  });
});
