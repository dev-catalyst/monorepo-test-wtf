import { API } from '../support/helpers/axios';

describe('[/wallet/*]', () => {
  describe('POST /wallet/play', () => {
    const validSessionId = 'test-session-abc';

    it('should place a bet successfully', async () => {
      const res = await API.post('/wallet/play', {
        session_id: validSessionId,
        amount: 50,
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
        session_id: validSessionId,
        amount: 25.5,
      });

      expect(res.data).toHaveProperty('balance');
      expect(res.data).toHaveProperty('transaction_id');
      expect(res.data).toHaveProperty('round_id');
    });

    it('should return 400 for negative bet amount', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: validSessionId,
          amount: -50,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 for zero bet amount', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: validSessionId,
          amount: 0,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when session ID is missing', async () => {
      try {
        await API.post('/wallet/play', {
          amount: 50,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when amount is missing', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: validSessionId,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when session ID is empty string', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: '',
          amount: 50,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when session ID is not a string', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: 12345,
          amount: 50,
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when amount is not a number', async () => {
      try {
        await API.post('/wallet/play', {
          session_id: validSessionId,
          amount: 'fifty',
        });
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should handle very small bet amounts', async () => {
      const res = await API.post('/wallet/play', {
        session_id: validSessionId,
        amount: 0.01,
      });

      expect(res.data).toHaveProperty('round_id');
    });

    it('should handle large bet amounts', async () => {
      const res = await API.post('/wallet/play', {
        session_id: validSessionId,
        amount: 999999.99,
      });

      expect(res.data).toHaveProperty('round_id');
    });

    it('should return proper structure on success', async () => {
      const res = await API.post('/wallet/play', {
        session_id: validSessionId,
        amount: 50,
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
      const res = await API.post('/wallet/play', {
        session_id: 'session-with-special-chars-!@#',
        amount: 50,
      });

      expect(res.data).toHaveProperty('round_id');
    });
  });
});
