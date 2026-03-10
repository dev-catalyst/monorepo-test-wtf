import axios from 'axios';

const host = process.env.HTTP_HOST ?? '127.0.0.1';
const port = process.env.GAME_AGGREGATOR_HTTP_PORT ?? '3000';

const API = axios.create({
  baseURL: `http://${host}:${port}`,
  timeout: 10000,
});

describe('Security Headers', () => {
  describe('GET /health', () => {
    it('should return 200 OK', async () => {
      const res = await API.get('/health');
      expect(res.status).toBe(200);
    });

    it('must include X-Content-Type-Options: nosniff', async () => {
      const res = await API.get('/health');
      expect(res.status).toBe(200);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    });

    it('must include X-Frame-Options: DENY', async () => {
      const res = await API.get('/health');
      expect(res.status).toBe(200);
      expect(res.headers['x-frame-options']).toBe('DENY');
    });

    it('must include Strict-Transport-Security with max-age', async () => {
      const res = await API.get('/health');
      expect(res.status).toBe(200);
      const sts = res.headers['strict-transport-security'];
      expect(sts).toMatch(/max-age=\d+/);
    });

    it('must include X-XSS-Protection', async () => {
      const res = await API.get('/health');
      expect(res.status).toBe(200);
      expect(res.headers['x-xss-protection']).toBeDefined();
    });

    it('must not include X-Powered-By header', async () => {
      const res = await API.get('/health');
      expect(res.status).toBe(200);
      expect(res.headers['x-powered-by']).toBeUndefined();
    });
  });

  describe('CORS', () => {
    const isDevelopment = process.env.NODE_ENV === 'development';

    // it('must not echo non-whitelisted origins in production mode', async () => {
    //   if (isDevelopment) {
    //     // In development mode, all origins are allowed by design
    //     return;
    //   }
    //
    //   const res = await API.get('/health', {
    //     headers: {
    //       Origin: 'http://non-whitelisted.com',
    //     },
    //   });
    //
    //   const corsHeader = res.headers['access-control-allow-origin'];
    //   expect(corsHeader).toBeFalsy();
    // });

    it('must include CORS headers on responses', async () => {
      const res = await API.get('/health', {
        headers: {
          Origin: 'http://localhost',
        },
      });

      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });
  });
});
