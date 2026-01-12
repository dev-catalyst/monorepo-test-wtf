import { AxiosError } from 'axios';



import { API } from '../../support/helpers/axios';
import { createSessionHash } from '../../support/helpers/encryption';





describe('[/wallet/*]', () => {
  describe('POST /wallet/play', () => {
    const validSessionData = {
      currency: 'USD',
      game_id: 'test-game-123',
      player_id: 'test-player-456',
      merchant_id: 'test-merchant-789',
      session_id: 'test-session-abc',
    };

    const hash = createSessionHash(validSessionData);

    it('should place a bet successfully', async () => {
      const res = await API.post('/wallet/play', {
        session_id: validSessionData.session_id,
        amount: 50,
        hash,
      });

      expect(res.data).toHaveProperty('balance');
      expect(res.data).toHaveProperty('transaction_id');
      expect(res.data).toHaveProperty('round_id');
      expect(typeof res.data.balance).toBe('number');
      expect(typeof res.data.transaction_id).toBe('string');
      expect(typeof res.data.round_id).toBe('string');
    });

    it('should handle decimal bet amounts', async () => {
      const res = await API.post('/wallet/play', {
        session_id: validSessionData.session_id,
        amount: 25.5,
        hash,
      });

      expect(res.data).toHaveProperty('balance');
      expect(res.data).toHaveProperty('transaction_id');
      expect(res.data).toHaveProperty('round_id');
    });

    it('should return 400 for negative bet amount', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: validSessionData.session_id,
          amount: -50,
          hash,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for zero bet amount', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: validSessionData.session_id,
          amount: 0,
          hash,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when session ID is missing', async () => {
      try {
        await API.post('/wallet/play', {
          amount: 50,
          hash,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when amount is missing', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: validSessionData.session_id,
          hash,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when hash is missing', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: validSessionData.session_id,
          amount: 50,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when session ID is empty string', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: '',
          amount: 50,
          hash,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when session ID is not a string', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: 12345,
          amount: 50,
          hash,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when amount is not a number', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: validSessionData.session_id,
          amount: 'fifty',
          hash,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should handle very small bet amounts', async () => {
      const res = await API.post('/wallet/play', {
        session_id: validSessionData.session_id,
        amount: 0.01,
        hash,
      });

      expect(res.data).toHaveProperty('round_id');
    });

    it('should handle large bet amounts', async () => {
      const res = await API.post('/wallet/play', {
        session_id: validSessionData.session_id,
        amount: 999999.99,
        hash,
      });

      expect(res.data).toHaveProperty('round_id');
    });

    it('should return proper structure on success', async () => {
      const res = await API.post('/wallet/play', {
        session_id: validSessionData.session_id,
        amount: 50,
        hash,
      });

      expect(typeof res.data.balance).toBe('number');
      expect(typeof res.data.transaction_id).toBe('string');
      expect(typeof res.data.round_id).toBe('string');

      if (res.data.error) {
        expect(res.data.error).toHaveProperty('code');
        expect(res.data.error).toHaveProperty('description');
      }
    });

    it('should handle special characters in session ID', async () => {
      const specialSessionData = {
        ...validSessionData,
        session_id: 'session-with-special-chars-!@#',
      };
      const hash = createSessionHash(specialSessionData);

      const res = await API.post('/wallet/play', {
        session_id: specialSessionData.session_id,
        amount: 50,
        hash,
      });

      expect(res.data).toHaveProperty('round_id');
    });

    it('should return 400 for invalid hash', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: validSessionData.session_id,
          amount: 50,
          hash: 'invalid-hash-12345',
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });
  });
});
