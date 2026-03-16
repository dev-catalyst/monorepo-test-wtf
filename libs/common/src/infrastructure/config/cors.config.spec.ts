import { getCorsConfig } from './cors.config';

describe('getCorsConfig', () => {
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

  it('should allow all origins', () => {
    const config = getCorsConfig();

    expect(config.origin).toBe('*');
  });
});
