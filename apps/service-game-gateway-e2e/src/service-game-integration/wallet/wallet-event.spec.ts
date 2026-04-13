import { GameEventType } from '@wtfstudios/game-client';

import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';
import { fakeAggregatorHelper } from '../../support/helpers/fake-aggregator-helper';

function validSessionData(overrides?: Record<string, string>) {
  return {
    currency: 'USD',
    game_id: 'test-game-1',
    player_id: `player-evt-${Date.now()}`,
    merchant_id: 'test-merchant-1',
    session_id: `session-evt-${Date.now()}`,
    ...overrides,
  };
}

async function createRound(hash: string, amount = 10) {
  const res = await API.post('/wallet/play', { hash, amount });
  return res.data;
}

describe('[POST /wallet/event]', () => {
  beforeEach(async () => {
    await fakeAggregatorHelper.reset();
  });

  it('should track a PLINKO_DROP event successfully', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);
    const playData = await createRound(hash);

    const res = await API.post('/wallet/event', {
      hash,
      round_id: playData.round_id,
      event_type: 'PLINKO_DROP',
    });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('event_id');
    expect(res.data).toHaveProperty('round_id', playData.round_id);
    expect(res.data).toHaveProperty('event_type', 'PLINKO_DROP');
    expect(res.data).toHaveProperty('timestamp');
    expect(res.data).toHaveProperty('is_round_closed', true);
    expect(res.data).toHaveProperty('round_results');
    expect(res.data.round_results).toHaveProperty('outcome');
    expect(res.data.round_results).toHaveProperty('result');
    expect(res.data.round_results).toHaveProperty('multiplier');
    expect(typeof res.data.round_results.multiplier).toBe('number');
  });

  it(`should track a ${GameEventType.FLUSH_EVENT} successfully`, async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);
    const playData = await createRound(hash);

    const res = await API.post('/wallet/event', {
      hash,
      round_id: playData.round_id,
      event_type: GameEventType.FLUSH_EVENT,
    });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('event_id');
    expect(res.data).toHaveProperty('round_id', playData.round_id);
    expect(res.data).toHaveProperty('event_type', GameEventType.FLUSH_EVENT);
    expect(res.data).toHaveProperty('is_round_closed', true);
    expect(res.data).toHaveProperty('round_results');
    expect(res.data.round_results).toHaveProperty('multiplier');
  });

  it('should accept optional data parameter', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);
    const playData = await createRound(hash);

    const res = await API.post('/wallet/event', {
      hash,
      round_id: playData.round_id,
      event_type: GameEventType.FLUSH_EVENT,
      data: { risk_level: 'HIGH' },
    });

    expect(res.status).toBe(201);
    expect(res.data).toHaveProperty('round_results');
  });

  it('should return 400 when round_id is missing', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    try {
      await API.post('/wallet/event', {
        hash,
        event_type: 'PLINKO_DROP',
      });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return 400 when event_type is missing', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);
    const playData = await createRound(hash);

    try {
      await API.post('/wallet/event', {
        hash,
        round_id: playData.round_id,
      });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return 400 when hash is missing', async () => {
    try {
      await API.post('/wallet/event', {
        round_id: 'some-round-id',
        event_type: 'PLINKO_DROP',
      });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBe(400);
    }
  });

  it('should return error when round does not exist', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);

    try {
      await API.post('/wallet/event', {
        hash,
        round_id: 'non-existent-round-id',
        event_type: 'PLINKO_DROP',
      });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBeGreaterThanOrEqual(400);
    }
  });

  it('should return error when round is already completed', async () => {
    const sessionData = validSessionData();
    const hash = createSessionHash(sessionData);
    const playData = await createRound(hash);

    // End the round first
    await API.post('/wallet/end-round', {
      hash,
      round_id: playData.round_id,
    });

    // Now try to send an event on the completed round
    try {
      await API.post('/wallet/event', {
        hash,
        round_id: playData.round_id,
        event_type: 'PLINKO_DROP',
      });
      fail('Expected request to fail');
    } catch (error: any) {
      expect(error.response.status).toBeGreaterThanOrEqual(400);
    }
  });
});
