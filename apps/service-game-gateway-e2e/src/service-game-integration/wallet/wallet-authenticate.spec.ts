import { ApiErrorCode } from '@wtfstudios/common';

import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';

describe('[/wallet/*]', () => {
  describe('POST /wallet/authenticate', () => {
    const validSessionData = {
      currency: 'USD',
      game_id: 'test-game-123',
      player_id: 'test-player-456',
      merchant_id: 'test-merchant-789',
      session_id: 'test-session-abc',
    };

    it('should authenticate valid session hash successfully', async () => {
      const hash = createSessionHash(validSessionData);

      const res = await API.post('/wallet/authenticate', {
        hash,
      });

      expect(res.data).toHaveProperty('currency', validSessionData.currency);
      expect(res.data).toHaveProperty(
        'session_id',
        validSessionData.session_id,
      );
    });

    it('should return session data with correct structure', async () => {
      const hash = createSessionHash(validSessionData);

      const res = await API.post('/wallet/authenticate', {
        hash,
      });

      expect(typeof res.data.currency).toBe('string');
      expect(typeof res.data.session_id).toBe('string');
    });

    it('should return 400 for invalid hash format', async () => {
      try {
        await API.post('/wallet/authenticate', {
          hash: 'invalid-hash-format',
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toHaveProperty(
          'code',
          ApiErrorCode.GAME_SESSION_INVALID,
        );
      }
    });

    it('should return 400 for tampered hash', async () => {
      const hash = createSessionHash(validSessionData);
      const tamperedHash = hash.substring(0, hash.length - 5) + '00000';

      try {
        await API.post('/wallet/authenticate', {
          hash: tamperedHash,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toHaveProperty(
          'code',
          ApiErrorCode.GAME_SESSION_INVALID,
        );
      }
    });

    it('should return 400 when hash is missing', async () => {
      try {
        await API.post('/wallet/authenticate', {});
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when hash is empty string', async () => {
      try {
        await API.post('/wallet/authenticate', {
          hash: '',
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when hash is not a string', async () => {
      try {
        await API.post('/wallet/authenticate', {
          hash: 12345,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for session data missing currency', async () => {
      const invalidData: { [key: string]: any } = { ...validSessionData };
      delete invalidData.currency;
      const hash = createSessionHash(invalidData as any);

      try {
        await API.post('/wallet/authenticate', {
          hash,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toHaveProperty(
          'code',
          ApiErrorCode.GAME_SESSION_INVALID,
        );
      }
    });

    it('should return 400 for session data missing session_id', async () => {
      const invalidData: { [key: string]: any } = { ...validSessionData };
      delete invalidData.session_id;
      const hash = createSessionHash(invalidData as any);

      try {
        await API.post('/wallet/authenticate', {
          hash,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toHaveProperty(
          'code',
          ApiErrorCode.GAME_SESSION_INVALID,
        );
      }
    });

    it('should handle different currencies', async () => {
      const currencies = ['USD', 'EUR', 'GBP', 'BTC'];

      for (const currency of currencies) {
        const sessionData = { ...validSessionData, currency };
        const hash = createSessionHash(sessionData);

        const res = await API.post('/wallet/authenticate', {
          hash,
        });

        expect(res.data.currency).toBe(currency);
      }
    });

    it('should handle special characters in session fields', async () => {
      const specialSessionData = {
        currency: 'USD',
        game_id: 'game-with-special-chars-!@#',
        player_id: 'player_with_underscores_123',
        merchant_id: 'merchant-with-dashes-456',
        session_id: 'session.with.dots.789',
      };

      const hash = createSessionHash(specialSessionData);

      const res = await API.post('/wallet/authenticate', {
        hash,
      });

      expect(res.data.currency).toBe(specialSessionData.currency);
      expect(res.data.session_id).toBe(specialSessionData.session_id);
    });

    it('should handle long session field values', async () => {
      const longSessionData = {
        currency: 'USD',
        game_id: 'a'.repeat(100),
        player_id: 'b'.repeat(100),
        merchant_id: 'c'.repeat(100),
        session_id: 'd'.repeat(100),
      };

      const hash = createSessionHash(longSessionData);

      const res = await API.post('/wallet/authenticate', {
        hash,
      });

      expect(res.data.currency).toBe(longSessionData.currency);
      expect(res.data.session_id).toBe(longSessionData.session_id);
    });

    it('should not include latest_round when no rounds exist for session', async () => {
      const uniqueSessionData = {
        currency: 'USD',
        game_id: 'test-game-no-rounds',
        player_id: 'test-player-no-rounds',
        merchant_id: 'test-merchant-no-rounds',
        session_id: `test-session-no-rounds-${Date.now()}`,
      };

      const hash = createSessionHash(uniqueSessionData);

      const res = await API.post('/wallet/authenticate', {
        hash,
      });

      expect(res.data).toHaveProperty('currency', uniqueSessionData.currency);
      expect(res.data).toHaveProperty(
        'session_id',
        uniqueSessionData.session_id,
      );
      expect(res.data).not.toHaveProperty('latest_round');
    });

    it('should include latest_round when a round exists for session', async () => {
      const uniqueSessionData = {
        currency: 'USD',
        game_id: 'test-game-with-round',
        player_id: 'test-player-with-round',
        merchant_id: 'test-merchant-with-round',
        session_id: `test-session-with-round-${Date.now()}`,
      };

      const hash = createSessionHash(uniqueSessionData);

      // First, create a round by placing a bet
      const playRes = await API.post('/wallet/play', {
        session_id: uniqueSessionData.session_id,
        amount: 50,
        hash,
      });

      expect(playRes.data).toHaveProperty('round_id');

      // Now authenticate and check for latest_round
      const authRes = await API.post('/wallet/authenticate', {
        hash,
      });

      expect(authRes.data).toHaveProperty(
        'currency',
        uniqueSessionData.currency,
      );
      expect(authRes.data).toHaveProperty(
        'session_id',
        uniqueSessionData.session_id,
      );
      expect(authRes.data).toHaveProperty('latest_round');
      expect(authRes.data.latest_round).toHaveProperty('status');
      expect(authRes.data.latest_round).toHaveProperty('bet_amount', 50);
      expect(authRes.data.latest_round).toHaveProperty('win_amount', 0);
      expect(typeof authRes.data.latest_round.status).toBe('string');
      expect(typeof authRes.data.latest_round.bet_amount).toBe('number');
      expect(typeof authRes.data.latest_round.win_amount).toBe('number');
    });

    it('should return the latest round when multiple rounds exist', async () => {
      const uniqueSessionData = {
        currency: 'USD',
        game_id: 'test-game-multiple-rounds',
        player_id: 'test-player-multiple-rounds',
        merchant_id: 'test-merchant-multiple-rounds',
        session_id: `test-session-multiple-rounds-${Date.now()}`,
      };

      const hash = createSessionHash(uniqueSessionData);

      // Create first round with bet amount 10
      await API.post('/wallet/play', {
        session_id: uniqueSessionData.session_id,
        amount: 10,
        hash,
      });

      // Wait a bit to ensure different timestamps
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Create second round with bet amount 25
      await API.post('/wallet/play', {
        session_id: uniqueSessionData.session_id,
        amount: 25,
        hash,
      });

      // Wait a bit to ensure different timestamps
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Create third round with bet amount 50
      await API.post('/wallet/play', {
        session_id: uniqueSessionData.session_id,
        amount: 50,
        hash,
      });

      // Authenticate and verify we get the latest round (50)
      const authRes = await API.post('/wallet/authenticate', {
        hash,
      });

      expect(authRes.data).toHaveProperty('latest_round');
      expect(authRes.data.latest_round).toHaveProperty('bet_amount', 50);
      expect(authRes.data.latest_round).toHaveProperty('status');
      expect(authRes.data.latest_round).toHaveProperty('win_amount');
    });

    it('should return latest round with correct structure', async () => {
      const uniqueSessionData = {
        currency: 'EUR',
        game_id: 'test-game-structure',
        player_id: 'test-player-structure',
        merchant_id: 'test-merchant-structure',
        session_id: `test-session-structure-${Date.now()}`,
      };

      const hash = createSessionHash(uniqueSessionData);

      // Create a round
      await API.post('/wallet/play', {
        session_id: uniqueSessionData.session_id,
        amount: 100.5,
        hash,
      });

      // Authenticate
      const authRes = await API.post('/wallet/authenticate', {
        hash,
      });

      // Verify structure
      expect(authRes.data).toHaveProperty('currency', 'EUR');
      expect(authRes.data).toHaveProperty('session_id');
      expect(authRes.data).toHaveProperty('latest_round');

      const latestRound = authRes.data.latest_round;
      expect(latestRound).toHaveProperty('status');
      expect(latestRound).toHaveProperty('bet_amount');
      expect(latestRound).toHaveProperty('win_amount');

      // Should NOT have round_id or game_id
      expect(latestRound).not.toHaveProperty('round_id');
      expect(latestRound).not.toHaveProperty('game_id');
      expect(latestRound).not.toHaveProperty('player_id');
      expect(latestRound).not.toHaveProperty('merchant_id');
      expect(latestRound).not.toHaveProperty('session_id');
    });

    it('should isolate rounds between different sessions', async () => {
      const timestamp = Date.now();

      // Session A data
      const sessionA = {
        currency: 'USD',
        game_id: 'test-game-isolation',
        player_id: 'test-player-isolation',
        merchant_id: 'test-merchant-isolation',
        session_id: `test-session-a-${timestamp}`,
      };

      // Session B data - same player, game, merchant but different session
      const sessionB = {
        currency: 'USD',
        game_id: 'test-game-isolation',
        player_id: 'test-player-isolation',
        merchant_id: 'test-merchant-isolation',
        session_id: `test-session-b-${timestamp}`,
      };

      const hashA = createSessionHash(sessionA);
      const hashB = createSessionHash(sessionB);

      // Create rounds for Session A
      await API.post('/wallet/play', {
        session_id: sessionA.session_id,
        amount: 10,
        hash: hashA,
      });

      await new Promise((resolve) => setTimeout(resolve, 100));

      await API.post('/wallet/play', {
        session_id: sessionA.session_id,
        amount: 20,
        hash: hashA,
      });

      // Create rounds for Session B
      await API.post('/wallet/play', {
        session_id: sessionB.session_id,
        amount: 30,
        hash: hashB,
      });

      await new Promise((resolve) => setTimeout(resolve, 100));

      await API.post('/wallet/play', {
        session_id: sessionB.session_id,
        amount: 40,
        hash: hashB,
      });

      // Authenticate Session A and verify it only returns Session A's latest round
      const authResA = await API.post('/wallet/authenticate', {
        hash: hashA,
      });

      expect(authResA.data).toHaveProperty('session_id', sessionA.session_id);
      expect(authResA.data).toHaveProperty('latest_round');
      expect(authResA.data.latest_round).toHaveProperty('bet_amount', 20);
      expect(authResA.data.latest_round).not.toHaveProperty('bet_amount', 40);

      // Authenticate Session B and verify it only returns Session B's latest round
      const authResB = await API.post('/wallet/authenticate', {
        hash: hashB,
      });

      expect(authResB.data).toHaveProperty('session_id', sessionB.session_id);
      expect(authResB.data).toHaveProperty('latest_round');
      expect(authResB.data.latest_round).toHaveProperty('bet_amount', 40);
      expect(authResB.data.latest_round).not.toHaveProperty('bet_amount', 20);
    });
  });
});
