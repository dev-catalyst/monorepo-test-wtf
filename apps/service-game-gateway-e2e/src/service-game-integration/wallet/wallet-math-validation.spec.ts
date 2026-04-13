/* eslint-disable @typescript-eslint/no-require-imports */
import { GameEventType } from '@wtfstudios/game-client';

import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';
import { fakeAggregatorHelper } from '../../support/helpers/fake-aggregator-helper';

/**
 * Valid multipliers for each math model / risk level.
 * Derived at runtime from the certified probability tables (single source of truth).
 */
type RiskMultipliers = Record<string, number[]>;

function extractMultipliers(model: {
  riskLevelTables: Record<string, { multiplier: number }[]>;
}): RiskMultipliers {
  return Object.fromEntries(
    Object.entries(model.riskLevelTables).map(([level, entries]) => [
      level,
      entries.map((e) => e.multiplier),
    ]),
  );
}

const {
  PLINKO_MODEL,
} = require('../../../../service-game-gateway/src/game-round/infrastructure/services/plinko-math-model.service');
const {
  ROYAL_FLUSH_MODEL,
} = require('../../../../service-game-gateway/src/game-round/infrastructure/services/royal-flush-math-model.service');

const PLINKO_MULTIPLIERS: RiskMultipliers = extractMultipliers(PLINKO_MODEL);
const ROYAL_FLUSH_MULTIPLIERS: RiskMultipliers =
  extractMultipliers(ROYAL_FLUSH_MODEL);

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

  describe(GameEventType.FLUSH_EVENT, () => {
    it('should return a valid multiplier for default risk (MEDIUM)', async () => {
      const session = uniqueSession('flush-med');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(
        hash,
        10,
        GameEventType.FLUSH_EVENT,
      );

      expect(eventRes.round_results).toBeDefined();
      expect(ROYAL_FLUSH_MULTIPLIERS.MEDIUM).toContain(
        eventRes.round_results.multiplier,
      );
    });

    it('should return a valid multiplier for LOW risk', async () => {
      const session = uniqueSession('flush-low');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(
        hash,
        10,
        GameEventType.FLUSH_EVENT,
        {
          risk_level: 'LOW',
        },
      );

      expect(ROYAL_FLUSH_MULTIPLIERS.LOW).toContain(
        eventRes.round_results.multiplier,
      );
    });

    it('should return a valid multiplier for HIGH risk', async () => {
      const session = uniqueSession('flush-high');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(
        hash,
        10,
        GameEventType.FLUSH_EVENT,
        {
          risk_level: 'HIGH',
        },
      );

      expect(ROYAL_FLUSH_MULTIPLIERS.HIGH).toContain(
        eventRes.round_results.multiplier,
      );
    });

    it('should return outcome matching expected pattern', async () => {
      const session = uniqueSession('flush-outcome');
      const hash = createSessionHash(session);
      const { eventRes } = await playAndEvent(
        hash,
        10,
        GameEventType.FLUSH_EVENT,
      );

      expect(eventRes.round_results.outcome).toMatch(/^(Win \d+|No Win)$/);
    });

    it('should calculate correct win amount (bet * multiplier)', async () => {
      const session = uniqueSession('flush-win');
      const hash = createSessionHash(session);
      const betAmount = 25;
      const { eventRes, playRes } = await playAndEvent(
        hash,
        betAmount,
        GameEventType.FLUSH_EVENT,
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
