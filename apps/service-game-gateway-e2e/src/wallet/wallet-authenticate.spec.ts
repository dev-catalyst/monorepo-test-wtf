import { ApiErrorCode } from '@wtfstudios/common';

import { API } from '../support/helpers/axios';
import { createSessionHash } from '../support/helpers/encryption';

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
      expect(res.data).toHaveProperty('game_id', validSessionData.game_id);
      expect(res.data).toHaveProperty('player_id', validSessionData.player_id);
      expect(res.data).toHaveProperty(
        'merchant_id',
        validSessionData.merchant_id,
      );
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
      expect(typeof res.data.game_id).toBe('string');
      expect(typeof res.data.player_id).toBe('string');
      expect(typeof res.data.merchant_id).toBe('string');
      expect(typeof res.data.session_id).toBe('string');
    });

    it('should return 400 for invalid hash format', async () => {
      try {
        await API.post('/wallet/authenticate', {
          hash: 'invalid-hash-format',
        });
        fail('Should have thrown an error');
      } catch (error) {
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
      } catch (error) {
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
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when hash is empty string', async () => {
      try {
        await API.post('/wallet/authenticate', {
          hash: '',
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when hash is not a string', async () => {
      try {
        await API.post('/wallet/authenticate', {
          hash: 12345,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for session data missing currency', async () => {
      const invalidData = { ...validSessionData };
      delete invalidData.currency;
      const hash = createSessionHash(invalidData as any);

      try {
        await API.post('/wallet/authenticate', {
          hash,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toHaveProperty(
          'code',
          ApiErrorCode.GAME_SESSION_INVALID,
        );
      }
    });

    it('should return 400 for session data missing game_id', async () => {
      const invalidData = { ...validSessionData };
      delete invalidData.game_id;
      const hash = createSessionHash(invalidData as any);

      try {
        await API.post('/wallet/authenticate', {
          hash,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toHaveProperty(
          'code',
          ApiErrorCode.GAME_SESSION_INVALID,
        );
      }
    });

    it('should return 400 for session data missing player_id', async () => {
      const invalidData = { ...validSessionData };
      delete invalidData.player_id;
      const hash = createSessionHash(invalidData as any);

      try {
        await API.post('/wallet/authenticate', {
          hash,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toHaveProperty(
          'code',
          ApiErrorCode.GAME_SESSION_INVALID,
        );
      }
    });

    it('should return 400 for session data missing merchant_id', async () => {
      const invalidData = { ...validSessionData };
      delete invalidData.merchant_id;
      const hash = createSessionHash(invalidData as any);

      try {
        await API.post('/wallet/authenticate', {
          hash,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
        expect(error.response.data.error).toHaveProperty(
          'code',
          ApiErrorCode.GAME_SESSION_INVALID,
        );
      }
    });

    it('should return 400 for session data missing session_id', async () => {
      const invalidData = { ...validSessionData };
      delete invalidData.session_id;
      const hash = createSessionHash(invalidData as any);

      try {
        await API.post('/wallet/authenticate', {
          hash,
        });
        fail('Should have thrown an error');
      } catch (error) {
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

      expect(res.data.game_id).toBe(specialSessionData.game_id);
      expect(res.data.player_id).toBe(specialSessionData.player_id);
      expect(res.data.merchant_id).toBe(specialSessionData.merchant_id);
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

      expect(res.data.game_id).toBe(longSessionData.game_id);
      expect(res.data.player_id).toBe(longSessionData.player_id);
      expect(res.data.merchant_id).toBe(longSessionData.merchant_id);
      expect(res.data.session_id).toBe(longSessionData.session_id);
    });
  });
});
