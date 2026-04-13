import { GameEventType } from '@wtfstudios/game-client';

import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';
import { fakeAggregatorHelper } from '../../support/helpers/fake-aggregator-helper';

function uniqueSession(prefix: string) {
  const ts = Date.now();
  return {
    currency: 'USD',
    game_id: 'test-game-1',
    player_id: `player-seed-${prefix}-${ts}`,
    merchant_id: 'test-merchant-1',
    session_id: `session-seed-${prefix}-${ts}`,
  };
}

describe('[Seed Management]', () => {
  beforeEach(async () => {
    await fakeAggregatorHelper.reset();
  });

  describe('GET /seeds/active', () => {
    it('should return has_active_seed=false for new player', async () => {
      const session = uniqueSession('no-seed');
      const hash = createSessionHash(session);

      const res = await API.get('/seeds/active', { params: { hash } });

      expect(res.status).toBe(200);
      expect(res.data.has_active_seed).toBe(false);
    });

    it('should return active seed info after seed is created via event', async () => {
      const session = uniqueSession('after-event');
      const hash = createSessionHash(session);

      // Trigger seed creation by playing a round with event
      const playRes = await API.post('/wallet/play', { hash, amount: 10 });
      await API.post('/wallet/event', {
        hash,
        round_id: playRes.data.round_id,
        event_type: 'PLINKO_DROP',
      });

      const res = await API.get('/seeds/active', { params: { hash } });

      expect(res.status).toBe(200);
      expect(res.data.has_active_seed).toBe(true);
      expect(res.data.server_seed_hash).toBeDefined();
      expect(typeof res.data.server_seed_hash).toBe('string');
      expect(res.data.client_seed).toBeDefined();
      expect(typeof res.data.client_seed).toBe('string');
      expect(res.data.nonce).toBeGreaterThanOrEqual(1);
    });

    it('should never expose the raw server seed', async () => {
      const session = uniqueSession('no-expose');
      const hash = createSessionHash(session);

      const playRes = await API.post('/wallet/play', { hash, amount: 10 });
      await API.post('/wallet/event', {
        hash,
        round_id: playRes.data.round_id,
        event_type: GameEventType.FLUSH_EVENT,
      });

      const res = await API.get('/seeds/active', { params: { hash } });

      expect(res.data).not.toHaveProperty('server_seed');
    });

    it('should return 400 when hash is missing', async () => {
      try {
        await API.get('/seeds/active');
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });
  });

  describe('POST /seeds/client-seed', () => {
    it('should update client seed when nonce is 0', async () => {
      const session = uniqueSession('update-cs');
      const hash = createSessionHash(session);

      // First rotate to create a seed pair with nonce=0
      await API.post('/seeds/rotate', { hash });

      const res = await API.post('/seeds/client-seed', {
        hash,
        client_seed: 'my-custom-seed-123',
      });

      expect(res.status).toBe(201);
      expect(res.data.client_seed).toBe('my-custom-seed-123');
      expect(res.data.server_seed_hash).toBeDefined();
    });

    it('should fail to update client seed after a bet event (nonce > 0)', async () => {
      const session = uniqueSession('update-fail');
      const hash = createSessionHash(session);

      // Play and event to increment nonce
      const playRes = await API.post('/wallet/play', { hash, amount: 10 });
      await API.post('/wallet/event', {
        hash,
        round_id: playRes.data.round_id,
        event_type: 'PLINKO_DROP',
      });

      try {
        await API.post('/seeds/client-seed', {
          hash,
          client_seed: 'too-late-seed',
        });
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBeGreaterThanOrEqual(400);
      }
    });

    it('should return 400 when client_seed is missing', async () => {
      const session = uniqueSession('no-cs');
      const hash = createSessionHash(session);

      try {
        await API.post('/seeds/client-seed', { hash });
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when hash is missing', async () => {
      try {
        await API.post('/seeds/client-seed', {
          client_seed: 'my-seed',
        });
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });
  });

  describe('POST /seeds/rotate', () => {
    it('should create a new seed pair for new player', async () => {
      const session = uniqueSession('rotate-new');
      const hash = createSessionHash(session);

      const res = await API.post('/seeds/rotate', { hash });

      expect(res.status).toBe(201);
      expect(res.data.new_seed).toBeDefined();
      expect(res.data.new_seed.server_seed_hash).toBeDefined();
      expect(res.data.new_seed.client_seed).toBeDefined();
    });

    it('should reveal previous server seed on rotation', async () => {
      const session = uniqueSession('rotate-reveal');
      const hash = createSessionHash(session);

      // Create first seed
      const firstRotation = await API.post('/seeds/rotate', { hash });
      const firstHash = firstRotation.data.new_seed.server_seed_hash;

      // Play a round to use the seed
      const playRes = await API.post('/wallet/play', { hash, amount: 10 });
      await API.post('/wallet/event', {
        hash,
        round_id: playRes.data.round_id,
        event_type: GameEventType.FLUSH_EVENT,
      });

      // Rotate again to reveal previous seed
      const secondRotation = await API.post('/seeds/rotate', { hash });

      expect(secondRotation.data.previous_seed).toBeDefined();
      expect(secondRotation.data.previous_seed.server_seed).toBeDefined();
      expect(secondRotation.data.previous_seed.server_seed_hash).toBe(
        firstHash,
      );
      expect(secondRotation.data.previous_seed.client_seed).toBeDefined();
      expect(secondRotation.data.previous_seed.nonce).toBeGreaterThanOrEqual(1);

      // New seed should be different
      expect(secondRotation.data.new_seed.server_seed_hash).not.toBe(firstHash);
    });

    it('should accept optional custom client seed', async () => {
      const session = uniqueSession('rotate-custom');
      const hash = createSessionHash(session);

      const res = await API.post('/seeds/rotate', {
        hash,
        client_seed: 'custom-client-seed-xyz',
      });

      expect(res.status).toBe(201);
      expect(res.data.new_seed.client_seed).toBe('custom-client-seed-xyz');
    });

    it('should return 400 when hash is missing', async () => {
      try {
        await API.post('/seeds/rotate', {});
        fail('Expected request to fail');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });
  });

  describe('Seed lifecycle', () => {
    it('should track nonce across multiple events', async () => {
      const session = uniqueSession('nonce-track');
      const hash = createSessionHash(session);

      // Create seed via rotate
      await API.post('/seeds/rotate', { hash });

      // Check nonce is 0
      let seedInfo = await API.get('/seeds/active', { params: { hash } });
      expect(seedInfo.data.nonce).toBe(0);

      // Play first round with event
      const play1 = await API.post('/wallet/play', { hash, amount: 10 });
      await API.post('/wallet/event', {
        hash,
        round_id: play1.data.round_id,
        event_type: 'PLINKO_DROP',
      });

      // Check nonce incremented
      seedInfo = await API.get('/seeds/active', { params: { hash } });
      expect(seedInfo.data.nonce).toBe(1);

      // End first round and play second
      await API.post('/wallet/end-round', {
        hash,
        round_id: play1.data.round_id,
      });

      const play2 = await API.post('/wallet/play', { hash, amount: 10 });
      await API.post('/wallet/event', {
        hash,
        round_id: play2.data.round_id,
        event_type: GameEventType.FLUSH_EVENT,
      });

      // Check nonce incremented again
      seedInfo = await API.get('/seeds/active', { params: { hash } });
      expect(seedInfo.data.nonce).toBe(2);
    });
  });
});
