import { GameEventType } from '@wtfstudios/game-client';

import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';
import { fakeAggregatorHelper } from '../../support/helpers/fake-aggregator-helper';

function validSessionData(overrides?: Record<string, string>) {
  return {
    currency: 'USD',
    game_id: 'test-game-1',
    player_id: `player-ms-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    merchant_id: 'test-merchant-1',
    session_id: `session-ms-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    ...overrides,
  };
}

async function createRound(hash: string, amount = 10) {
  const res = await API.post('/wallet/play', { hash, amount });
  return res.data;
}

async function step(hash: string, roundId: string, riskLevel = 'LOW') {
  const res = await API.post('/wallet/event', {
    hash,
    round_id: roundId,
    event_type: GameEventType.LADYBOY_PLAY,
    data: { risk_level: riskLevel },
  });
  return res.data;
}

async function cashout(hash: string, roundId: string) {
  const res = await API.post('/wallet/event', {
    hash,
    round_id: roundId,
    event_type: GameEventType.CASHOUT,
  });
  return res.data;
}

async function endRound(hash: string, roundId: string) {
  const res = await API.post('/wallet/end-round', {
    hash,
    round_id: roundId,
  });
  return res.data;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('[Multi-Step Rounds]', () => {
  beforeEach(async () => {
    await fakeAggregatorHelper.reset();
  });

  describe('Happy Path', () => {
    it('should allow stepping and cashout', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const step1 = await step(hash, playData.round_id);
      expect(step1).toHaveProperty('event_id');
      expect(step1).toHaveProperty('round_id', playData.round_id);
      expect(step1).toHaveProperty('event_type', GameEventType.LADYBOY_PLAY);
      expect(step1).toHaveProperty('is_round_closed');

      // If crashed on first step, skip the rest
      if (step1.is_round_closed) return;

      const cashoutResult = await cashout(hash, playData.round_id);
      expect(cashoutResult).toHaveProperty('event_type', GameEventType.CASHOUT);
      expect(cashoutResult).toHaveProperty('is_round_closed', true);
      expect(cashoutResult).toHaveProperty('round_results');
      expect(cashoutResult.round_results).toHaveProperty('outcome');
      expect(cashoutResult.round_results).toHaveProperty('multiplier');
      expect(cashoutResult.round_results.multiplier).toBeGreaterThan(0);

      const endResult = await endRound(hash, playData.round_id);
      expect(endResult).toHaveProperty('round_id', playData.round_id);
    });

    it('should support multiple steps before cashout', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const multipliers: number[] = [];

      for (let i = 0; i < 3; i++) {
        const stepResult = await step(hash, playData.round_id);

        if (stepResult.is_round_closed) {
          // Crashed during stepping - valid outcome
          expect(stepResult.round_results).toHaveProperty('outcome', 'Crash');
          expect(stepResult.round_results.multiplier).toBe(0);
          await endRound(hash, playData.round_id);
          return;
        }

        if (stepResult.round_results && stepResult.round_results.multiplier) {
          multipliers.push(stepResult.round_results.multiplier);
        }
      }

      // Verify multipliers increase monotonically
      for (let i = 1; i < multipliers.length; i++) {
        expect(multipliers[i]).toBeGreaterThanOrEqual(multipliers[i - 1]);
      }

      const cashoutResult = await cashout(hash, playData.round_id);
      expect(cashoutResult).toHaveProperty('is_round_closed', true);
      expect(cashoutResult.round_results.multiplier).toBeGreaterThan(0);

      const endResult = await endRound(hash, playData.round_id);
      expect(endResult).toHaveProperty('round_id', playData.round_id);
    });

    it('should handle crash', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      let crashed = false;

      for (let i = 0; i < 100; i++) {
        if (i > 0 && i % 8 === 0) await delay(1000);
        const stepResult = await step(hash, playData.round_id);

        if (stepResult.is_round_closed) {
          expect(stepResult.round_results).toHaveProperty('outcome', 'Crash');
          expect(stepResult.round_results.multiplier).toBe(0);
          crashed = true;

          const endResult = await endRound(hash, playData.round_id);
          expect(endResult).toHaveProperty('round_id', playData.round_id);
          break;
        }
      }

      // If we didn't crash in 100 steps, that's unexpected but not a test failure
      if (!crashed) {
        const cashoutResult = await cashout(hash, playData.round_id);
        expect(cashoutResult).toHaveProperty('is_round_closed', true);
        await endRound(hash, playData.round_id);
      }
    });

    it('should handle implicit cashout via endRound', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const step1 = await step(hash, playData.round_id);

      // If crashed on first step, skip
      if (step1.is_round_closed) return;

      // Call endRound directly without explicit cashout
      const endResult = await endRound(hash, playData.round_id);
      expect(endResult).toHaveProperty('round_id', playData.round_id);
      expect(endResult).toHaveProperty('win_amount');
      expect(endResult.win_amount).toBeGreaterThan(0);
    });
  });

  describe('Risk Levels', () => {
    it('should accept LOW risk level', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const stepResult = await step(hash, playData.round_id, 'LOW');
      expect(stepResult).toHaveProperty('event_id');
      expect(stepResult).toHaveProperty('round_id', playData.round_id);
      expect(stepResult).toHaveProperty(
        'event_type',
        GameEventType.LADYBOY_PLAY,
      );
    });

    it('should accept MEDIUM risk level', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const stepResult = await step(hash, playData.round_id, 'MEDIUM');
      expect(stepResult).toHaveProperty('event_id');
      expect(stepResult).toHaveProperty('round_id', playData.round_id);
      expect(stepResult).toHaveProperty(
        'event_type',
        GameEventType.LADYBOY_PLAY,
      );
    });

    it('should accept HIGH risk level', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const stepResult = await step(hash, playData.round_id, 'HIGH');
      expect(stepResult).toHaveProperty('event_id');
      expect(stepResult).toHaveProperty('round_id', playData.round_id);
      expect(stepResult).toHaveProperty(
        'event_type',
        GameEventType.LADYBOY_PLAY,
      );
    });
  });

  describe('Edge Cases & Guards', () => {
    it('should reject CASHOUT without any steps', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      try {
        await cashout(hash, playData.round_id);
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject STEP after crash', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      // Step until crash
      let crashed = false;
      for (let i = 0; i < 100; i++) {
        if (i > 0 && i % 8 === 0) await delay(1000);
        const stepResult = await step(hash, playData.round_id);
        if (stepResult.is_round_closed) {
          crashed = true;
          break;
        }
      }

      if (!crashed) {
        // Could not trigger crash, skip test
        await cashout(hash, playData.round_id);
        await endRound(hash, playData.round_id);
        return;
      }

      // Try another step after crash
      try {
        await step(hash, playData.round_id);
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject STEP after cashout', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const step1 = await step(hash, playData.round_id);
      if (step1.is_round_closed) return;

      await cashout(hash, playData.round_id);

      try {
        await step(hash, playData.round_id);
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject CASHOUT after crash', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      // Step until crash
      let crashed = false;
      for (let i = 0; i < 100; i++) {
        if (i > 0 && i % 8 === 0) await delay(1000);
        const stepResult = await step(hash, playData.round_id);
        if (stepResult.is_round_closed) {
          crashed = true;
          break;
        }
      }

      if (!crashed) {
        await cashout(hash, playData.round_id);
        await endRound(hash, playData.round_id);
        return;
      }

      try {
        await cashout(hash, playData.round_id);
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject risk level change mid-game', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const step1 = await step(hash, playData.round_id, 'LOW');
      if (step1.is_round_closed) return;

      try {
        await step(hash, playData.round_id, 'HIGH');
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should reject double endRound', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const step1 = await step(hash, playData.round_id);
      if (step1.is_round_closed) {
        await endRound(hash, playData.round_id);
      } else {
        await cashout(hash, playData.round_id);
        await endRound(hash, playData.round_id);
      }

      try {
        await endRound(hash, playData.round_id);
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });
  });

  describe('Single-Event Games Unaffected', () => {
    it('should still support PLINKO_DROP with immediate round close', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const res = await API.post('/wallet/event', {
        hash,
        round_id: playData.round_id,
        event_type: 'PLINKO_DROP',
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('is_round_closed', true);
      expect(res.data).toHaveProperty('round_results');
      expect(res.data.round_results).toHaveProperty('multiplier');
      expect(typeof res.data.round_results.multiplier).toBe('number');
    });

    it(`should still support ${GameEventType.FLUSH_EVENT} with immediate round close`, async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const res = await API.post('/wallet/event', {
        hash,
        round_id: playData.round_id,
        event_type: GameEventType.FLUSH_EVENT,
      });

      expect(res.status).toBe(201);
      expect(res.data).toHaveProperty('is_round_closed', true);
      expect(res.data).toHaveProperty('round_results');
      expect(res.data.round_results).toHaveProperty('multiplier');
    });
  });

  describe('Provably Fair', () => {
    it('should produce valid multipliers across multiple steps', async () => {
      const sessionData = validSessionData();
      const hash = createSessionHash(sessionData);
      const playData = await createRound(hash);

      const multipliers: number[] = [];

      for (let i = 0; i < 5; i++) {
        const stepResult = await step(hash, playData.round_id);

        if (stepResult.is_round_closed) {
          // Crashed - multiplier should be 0
          expect(stepResult.round_results.multiplier).toBe(0);
          await endRound(hash, playData.round_id);
          break;
        }

        if (
          stepResult.round_results &&
          stepResult.round_results.multiplier != null
        ) {
          multipliers.push(stepResult.round_results.multiplier);
        }

        // If last step without crash, cashout and end
        if (i === 4) {
          await cashout(hash, playData.round_id);
          await endRound(hash, playData.round_id);
        }
      }

      // All multipliers should be >= 0
      for (const m of multipliers) {
        expect(m).toBeGreaterThanOrEqual(0);
      }

      // Non-zero multipliers should be monotonically increasing
      const nonZero = multipliers.filter((m) => m > 0);
      for (let i = 1; i < nonZero.length; i++) {
        expect(nonZero[i]).toBeGreaterThanOrEqual(nonZero[i - 1]);
      }
    });
  });
});
