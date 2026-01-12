import { API } from '../../support/helpers/axios';





describe('[/wallet/*]', () => {
  describe('POST /wallet/end-round', () => {
    const validSessionId = 'test-session-abc';

    it('should end round successfully', async () => {
      const res = await API.post('/wallet/end-round', {
        session_id: validSessionId,
      });

      expect(res.data).toHaveProperty('balance');
      expect(res.data).toHaveProperty('transaction_id');
      expect(res.data).toHaveProperty('round_id');
      expect(typeof res.data.balance).toBe('number');
      expect(typeof res.data.transaction_id).toBe('string');
      expect(typeof res.data.round_id).toBe('string');
    });

    it('should work with optional round_id', async () => {
      const res = await API.post('/wallet/end-round', {
        session_id: validSessionId,
        round_id: 'round-123',
      });

      expect(res.data).toHaveProperty('round_id');
    });

    it('should return 400 when session_id is missing', async () => {
      try {
        await API.post('/wallet/end-round', {});
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when session_id is empty string', async () => {
      try {
        await API.post('/wallet/end-round', {
          session_id: '',
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when session_id is not a string', async () => {
      try {
        await API.post('/wallet/end-round', {
          session_id: 12345,
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return proper structure on success', async () => {
      const res = await API.post('/wallet/end-round', {
        session_id: validSessionId,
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
      const res = await API.post('/wallet/end-round', {
        session_id: 'session-with-special-chars-!@#',
      });

      expect(res.data).toHaveProperty('round_id');
    });
  });
});
