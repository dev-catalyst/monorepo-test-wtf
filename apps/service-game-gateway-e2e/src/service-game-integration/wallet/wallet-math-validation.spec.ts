import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';
import { fakeAggregatorHelper } from '../../support/helpers/fake-aggregator-helper';

/**
 * Valid multipliers for each math model / risk level.
 * Extracted from the certified probability tables.
 */
const PLINKO_MULTIPLIERS = {
  LOW: [15, 5, 2, 1.5, 1.3, 1.1, 1, 0.9, 0.65, 0.9, 1, 1.1, 1.3, 1.5, 2, 5, 15],
  MEDIUM: [
    50, 15, 5, 2.5, 1.5, 1.2, 1, 0.8, 0.53, 0.8, 1, 1.2, 1.5, 2.5, 5, 15, 50,
  ],
  HIGH: [
    400, 70, 15, 8, 4, 1.5, 0.86, 0.2, 0, 0.2, 0.86, 1.5, 4, 8, 15, 70, 400,
  ],
};

const ROYAL_FLUSH_MULTIPLIERS = {
  LOW: [0, 50, 35, 25, 15, 10, 7, 5, 3.5, 2.5, 1.5, 1, 0.7, 0.5, 0.4, 0.25],
  MEDIUM: [100, 70, 50, 30, 20, 15, 10, 7, 5, 3, 2, 1.5, 1, 0.7, 0.5, 0],
  HIGH: [250, 175, 125, 80, 50, 35, 25, 20, 12.5, 7.5, 5, 3.5, 2.5, 2, 1.25, 0],
};

function uniqueSession(prefix: string) {
  const ts = Date.now();
  return {
    currency: 'USD',
    game_id: 'test-game-1',
    player_id: `player-math-${prefix}-${ts}`,
    merchant_id: 'test-merchant-1',
    session_id: `session-math-${prefix}-${ts}`,
  };
}

async function playAndEvent(
  hash: string,
  amount: number,
  eventType: string,
  data?: object,
) {
  const playRes = await API.post('/wallet/play', { hash, amount });
  const eventRes = await API.post('/wallet/event', {
    hash,
    round_id: playRes.data.round_id,
    event_type: eventType,
    ...(data && { data }),
  });
  return { playRes: playRes.data, eventRes: eventRes.data };
}

describe('[Math Model Validation]', () => {
  beforeEach(async () => {
    await fakeAggregatorHelper.reset();
  });

  describe('PLINKO_DROP', () => {
    it('should return a valid multiplier for default risk (MEDIUM)', async () => {
      const session = uniqueSession('plinko-med');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(hash, 10, 'PLINKO_DROP');

      expect(eventRes.round_results).toBeDefined();
      expect(PLINKO_MULTIPLIERS.MEDIUM).toContain(
        eventRes.round_results.multiplier,
      );
    });

    it('should return a valid multiplier for LOW risk', async () => {
      const session = uniqueSession('plinko-low');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(hash, 10, 'PLINKO_DROP', {
        risk_level: 'LOW',
      });

      expect(PLINKO_MULTIPLIERS.LOW).toContain(
        eventRes.round_results.multiplier,
      );
    });

    it('should return a valid multiplier for HIGH risk', async () => {
      const session = uniqueSession('plinko-high');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(hash, 10, 'PLINKO_DROP', {
        risk_level: 'HIGH',
      });

      expect(PLINKO_MULTIPLIERS.HIGH).toContain(
        eventRes.round_results.multiplier,
      );
    });

    it('should return outcome matching "Slot N" pattern', async () => {
      const session = uniqueSession('plinko-outcome');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(hash, 10, 'PLINKO_DROP');

      expect(eventRes.round_results.outcome).toMatch(/^Slot \d+$/);
      const slotNumber = parseInt(
        eventRes.round_results.outcome.replace('Slot ', ''),
      );
      expect(slotNumber).toBeGreaterThanOrEqual(0);
      expect(slotNumber).toBeLessThanOrEqual(16);
    });

    it('should calculate correct win amount (bet * multiplier)', async () => {
      const session = uniqueSession('plinko-win');
      const hash = createSessionHash(session);
      const betAmount = 50;
      const { eventRes, playRes } = await playAndEvent(
        hash,
        betAmount,
        'PLINKO_DROP',
      );

      // End the round to get the win_amount from aggregator response
      const endRes = await API.post('/wallet/end-round', {
        hash,
        round_id: playRes.round_id,
      });

      const expectedWin = betAmount * eventRes.round_results.multiplier;
      expect(endRes.data.win_amount).toBeCloseTo(expectedWin, 2);
    });
  });

  describe('FLUSH_EVENT', () => {
    it('should return a valid multiplier for default risk (MEDIUM)', async () => {
      const session = uniqueSession('flush-med');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(hash, 10, 'FLUSH_EVENT');

      expect(eventRes.round_results).toBeDefined();
      expect(ROYAL_FLUSH_MULTIPLIERS.MEDIUM).toContain(
        eventRes.round_results.multiplier,
      );
    });

    it('should return a valid multiplier for LOW risk', async () => {
      const session = uniqueSession('flush-low');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(hash, 10, 'FLUSH_EVENT', {
        risk_level: 'LOW',
      });

      expect(ROYAL_FLUSH_MULTIPLIERS.LOW).toContain(
        eventRes.round_results.multiplier,
      );
    });

    it('should return a valid multiplier for HIGH risk', async () => {
      const session = uniqueSession('flush-high');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(hash, 10, 'FLUSH_EVENT', {
        risk_level: 'HIGH',
      });

      expect(ROYAL_FLUSH_MULTIPLIERS.HIGH).toContain(
        eventRes.round_results.multiplier,
      );
    });

    it('should return outcome matching expected pattern', async () => {
      const session = uniqueSession('flush-outcome');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(hash, 10, 'FLUSH_EVENT');

      expect(eventRes.round_results.outcome).toMatch(/^(Win \d+|No Win)$/);
    });

    it('should calculate correct win amount (bet * multiplier)', async () => {
      const session = uniqueSession('flush-win');
      const hash = createSessionHash(session);
      const betAmount = 25;
      const { eventRes, playRes } = await playAndEvent(
        hash,
        betAmount,
        'FLUSH_EVENT',
      );

      const endRes = await API.post('/wallet/end-round', {
        hash,
        round_id: playRes.round_id,
      });

      const expectedWin = betAmount * eventRes.round_results.multiplier;
      expect(endRes.data.win_amount).toBeCloseTo(expectedWin, 2);
    });
  });

  describe('Invalid event types', () => {
    it('should reject unsupported event type', async () => {
      const session = uniqueSession('invalid-evt');
      const hash = createSessionHash(session);
      const playRes = await API.post('/wallet/play', { hash, amount: 10 });

      try {
        await API.post('/wallet/event', {
          hash,
          round_id: playRes.data.round_id,
          event_type: 'UNKNOWN_EVENT',
        });
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject SPIN_START event (no math model registered)', async () => {
      const session = uniqueSession('spin-start');
      const hash = createSessionHash(session);
      const playRes = await API.post('/wallet/play', { hash, amount: 10 });

      try {
        await API.post('/wallet/event', {
          hash,
          round_id: playRes.data.round_id,
          event_type: 'SPIN_START',
        });
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });
  });

  describe('Full game flow', () => {
    it('should complete play -> event -> end-round with correct balance', async () => {
      const session = uniqueSession('full-flow');
      const hash = createSessionHash(session);
      const initialBalance = 1000;
      const betAmount = 100;

      await fakeAggregatorHelper.setSessionBalance(
        session.session_id,
        initialBalance,
      );

      // 1. Place bet
      const playRes = await API.post('/wallet/play', {
        hash,
        amount: betAmount,
      });
      expect(playRes.data.balance).toBe(initialBalance - betAmount);

      // 2. Send event (get game result)
      const eventRes = await API.post('/wallet/event', {
        hash,
        round_id: playRes.data.round_id,
        event_type: 'PLINKO_DROP',
      });
      expect(eventRes.data.is_round_closed).toBe(true);
      const winAmount = betAmount * eventRes.data.round_results.multiplier;

      // 3. End round (settle with aggregator)
      const endRes = await API.post('/wallet/end-round', {
        hash,
        round_id: playRes.data.round_id,
      });
      expect(endRes.data.win_amount).toBeCloseTo(winAmount, 2);
      expect(endRes.data.balance).toBeCloseTo(
        initialBalance - betAmount + winAmount,
        2,
      );
    });

    it('should handle zero-multiplier result correctly', async () => {
      // HIGH risk Plinko has slot 8 with 0x multiplier
      // We can't guarantee hitting it, but we can verify the flow handles
      // any multiplier correctly (including 0)
      const session = uniqueSession('zero-mult');
      const hash = createSessionHash(session);
      const betAmount = 10;

      const playRes = await API.post('/wallet/play', {
        hash,
        amount: betAmount,
      });
      const eventRes = await API.post('/wallet/event', {
        hash,
        round_id: playRes.data.round_id,
        event_type: 'PLINKO_DROP',
        data: { risk_level: 'HIGH' },
      });

      expect(eventRes.data.round_results.multiplier).toBeGreaterThanOrEqual(0);

      const endRes = await API.post('/wallet/end-round', {
        hash,
        round_id: playRes.data.round_id,
      });
      expect(endRes.data.win_amount).toBeGreaterThanOrEqual(0);
    });
  });
});
