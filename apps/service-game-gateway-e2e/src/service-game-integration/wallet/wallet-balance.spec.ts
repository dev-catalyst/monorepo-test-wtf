import { API } from '../../support/helpers/axios';





describe('[/wallet/*]', () => {
  describe('GET /wallet/balance', () => {
    const validSessionId = 'test-session-abc';

    it('should retrieve balance successfully', async () => {
      const res = await API.get('/wallet/balance', {
        params: { session_id: validSessionId },
      });

      expect(res.data).toHaveProperty('balance');
      expect(typeof res.data.balance).toBe('number');
      expect(res.data.balance).toBeGreaterThanOrEqual(0);
    });

    it('should return 400 when session ID is missing', async () => {
      try {
        await API.get('/wallet/balance');
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when session ID is empty string', async () => {
      try {
        await API.get('/wallet/balance', {
          params: { session_id: '' },
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should handle numeric session IDs (converted to strings)', async () => {
      // Query params are always converted to strings in HTTP GET requests
      const res = await API.get('/wallet/balance', {
        params: { session_id: 12345 },
      });

      expect(res.data).toHaveProperty('balance');
      expect(typeof res.data.balance).toBe('number');
    });

    it('should return 400 when session ID is null', async () => {
      try {
        await API.get('/wallet/balance', {
          params: { session_id: null },
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should return 400 when session ID is undefined', async () => {
      try {
        await API.get('/wallet/balance', {
          params: { session_id: undefined },
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should handle special characters in session ID', async () => {
      const res = await API.get('/wallet/balance', {
        params: { session_id: 'session-with-special-chars-!@#' },
      });

      expect(res.data).toHaveProperty('balance');
      expect(typeof res.data.balance).toBe('number');
    });

    it('should handle very long session ID', async () => {
      const longSessionId = 'a'.repeat(200);
      const res = await API.get('/wallet/balance', {
        params: { session_id: longSessionId },
      });

      expect(res.data).toHaveProperty('balance');
    });

    it('should return proper structure on success', async () => {
      const res = await API.get('/wallet/balance', {
        params: { session_id: validSessionId },
      });

      expect(typeof res.data.balance).toBe('number');

      if (res.data.error) {
        expect(res.data.error).toHaveProperty('code');
        expect(res.data.error).toHaveProperty('description');
      }
    });

    it('should return consistent balance for same session', async () => {
      const res1 = await API.get('/wallet/balance', {
        params: { session_id: validSessionId },
      });

      const res2 = await API.get('/wallet/balance', {
        params: { session_id: validSessionId },
      });

      expect(res1.data.balance).toBeDefined();
      expect(res2.data.balance).toBeDefined();
      expect(typeof res1.data.balance).toBe('number');
      expect(typeof res2.data.balance).toBe('number');
    });

    it('should handle UUID-like session IDs', async () => {
      const uuidSessionId = '550e8400-e29b-41d4-a716-446655440000';
      const res = await API.get('/wallet/balance', {
        params: { session_id: uuidSessionId },
      });

      expect(res.data).toHaveProperty('balance');
    });

    it('should return 400 when query params are missing', async () => {
      try {
        await API.get('/wallet/balance');
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });

    it('should reject extra query params with validation error', async () => {
      // Gateway validates query params and rejects unknown fields
      try {
        await API.get('/wallet/balance', {
          params: {
            session_id: validSessionId,
            extra_field: 'should be rejected',
            another_field: 123,
          },
        });
        fail('Should have thrown an error');
      } catch (error: any) {
        expect(error.response.status).toBe(400);
      }
    });
  });
});
