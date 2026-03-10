import { getCorsConfig } from './cors.config';

describe('getCorsConfig', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.CORS_ALLOWED_ORIGINS;
    delete process.env.NODE_ENV;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should return a valid CORS config object', () => {
    const config = getCorsConfig();

    expect(config.methods).toEqual([
      'GET',
      'POST',
      'PUT',
      'DELETE',
      'PATCH',
      'OPTIONS',
    ]);
    expect(config.credentials).toBe(true);
    expect(config.maxAge).toBe(86400);
  });

  it('should include X-Admin-Api-Key in allowedHeaders', () => {
    const config = getCorsConfig();

    expect(config.allowedHeaders).toContain('X-Admin-Api-Key');
  });

  it('should include X-Request-Id in exposedHeaders', () => {
    const config = getCorsConfig();

    expect(config.exposedHeaders).toContain('X-Request-Id');
  });

  describe('origin callback', () => {
    it('should allow requests with no origin (server-to-server)', (done) => {
      const config = getCorsConfig();
      const origin = config.origin as (
        origin: string | undefined,
        callback: (err: Error | null, allow?: boolean) => void,
      ) => void;

      origin(undefined, (err, allow) => {
        expect(err).toBeNull();
        expect(allow).toBe(true);
        done();
      });
    });

    it('should allow all origins in development mode', (done) => {
      process.env.NODE_ENV = 'development';
      const config = getCorsConfig();
      const origin = config.origin as (
        origin: string | undefined,
        callback: (err: Error | null, allow?: boolean) => void,
      ) => void;

      origin('http://evil.com', (err, allow) => {
        expect(err).toBeNull();
        expect(allow).toBe(true);
        done();
      });
    });

    it('should allow whitelisted origins in production', (done) => {
      process.env.NODE_ENV = 'production';
      process.env.CORS_ALLOWED_ORIGINS =
        'https://game.example.com,https://admin.example.com';
      const config = getCorsConfig();
      const origin = config.origin as (
        origin: string | undefined,
        callback: (err: Error | null, allow?: boolean) => void,
      ) => void;

      origin('https://game.example.com', (err, allow) => {
        expect(err).toBeNull();
        expect(allow).toBe(true);
        done();
      });
    });

    it('should reject non-whitelisted origins in production', (done) => {
      process.env.NODE_ENV = 'production';
      process.env.CORS_ALLOWED_ORIGINS = 'https://game.example.com';
      const config = getCorsConfig();
      const origin = config.origin as (
        origin: string | undefined,
        callback: (err: Error | null, allow?: boolean) => void,
      ) => void;

      origin('http://evil.com', (err) => {
        expect(err).toBeInstanceOf(Error);
        expect(err!.message).toBe('Not allowed by CORS');
        done();
      });
    });

    it('should reject origins when CORS_ALLOWED_ORIGINS is not set in production', (done) => {
      process.env.NODE_ENV = 'production';
      const config = getCorsConfig();
      const origin = config.origin as (
        origin: string | undefined,
        callback: (err: Error | null, allow?: boolean) => void,
      ) => void;

      origin('https://any-origin.com', (err) => {
        expect(err).toBeInstanceOf(Error);
        done();
      });
    });
  });
});
