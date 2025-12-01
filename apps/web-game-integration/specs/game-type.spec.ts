import { isAllowedIframeOrigin } from '../src/lib/utils/dom-utils';

// Mock the environment variable
const originalEnv = process.env;

describe('isAllowedIframeOrigin', () => {
  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should return false when origin is empty', () => {
    process.env.NEXT_PUBLIC_ALLOWED_ORIGINS =
      '*.example.com,specific.domain.com';
    expect(isAllowedIframeOrigin('')).toBe(false);
    expect(isAllowedIframeOrigin(null as any)).toBe(false);
    expect(isAllowedIframeOrigin(undefined as any)).toBe(false);
  });

  it('should match exact domains', () => {
    process.env.NEXT_PUBLIC_ALLOWED_ORIGINS =
      'https://specific.domain.com,http://another.example.com';

    expect(isAllowedIframeOrigin('https://specific.domain.com')).toBe(true);
    expect(isAllowedIframeOrigin('http://another.example.com')).toBe(true);
    expect(isAllowedIframeOrigin('https://not-allowed.com')).toBe(false);
  });

  it('should allow all origins when wildcard is "*"', () => {
    process.env.NEXT_PUBLIC_ALLOWED_ORIGINS = '*';

    // Should match any origin
    expect(isAllowedIframeOrigin('https://any.domain.com')).toBe(true);
    expect(isAllowedIframeOrigin('http://localhost:3000')).toBe(true);
    expect(isAllowedIframeOrigin('https://completely.different.org')).toBe(
      true,
    );
    expect(isAllowedIframeOrigin('https://example.com')).toBe(true);
    expect(isAllowedIframeOrigin('http://test.dev')).toBe(true);
  });

  it('should match wildcard subdomain patterns', () => {
    process.env.NEXT_PUBLIC_ALLOWED_ORIGINS = '*.example.com,*.mydomain.com';

    // Should match subdomains
    expect(isAllowedIframeOrigin('https://sub.example.com')).toBe(true);
    expect(isAllowedIframeOrigin('http://api.example.com')).toBe(true);
    expect(isAllowedIframeOrigin('https://deep.nested.example.com')).toBe(true);
    expect(isAllowedIframeOrigin('https://app.mydomain.com')).toBe(true);

    // Should match exact domain without subdomain
    expect(isAllowedIframeOrigin('https://example.com')).toBe(true);
    expect(isAllowedIframeOrigin('http://mydomain.com')).toBe(true);

    // Should not match unrelated domains
    expect(isAllowedIframeOrigin('https://example.org')).toBe(false);
    expect(isAllowedIframeOrigin('https://notmydomain.com')).toBe(false);
    expect(isAllowedIframeOrigin('https://examplecom.hacker.com')).toBe(false);
  });

  it('should handle mixed wildcard and exact patterns', () => {
    process.env.NEXT_PUBLIC_ALLOWED_ORIGINS =
      '*.example.com,https://specific.trusted.com,*.dev.local';

    // Wildcard matches
    expect(isAllowedIframeOrigin('https://api.example.com')).toBe(true);
    expect(isAllowedIframeOrigin('http://test.dev.local')).toBe(true);

    // Exact match
    expect(isAllowedIframeOrigin('https://specific.trusted.com')).toBe(true);

    // No matches
    expect(isAllowedIframeOrigin('https://specific.trusted.org')).toBe(false);
    expect(isAllowedIframeOrigin('https://other.trusted.com')).toBe(false);
  });

  it('should handle universal wildcard in mixed patterns', () => {
    process.env.NEXT_PUBLIC_ALLOWED_ORIGINS =
      'https://specific.domain.com,*,*.example.com';

    // Should match any origin due to universal wildcard
    expect(isAllowedIframeOrigin('https://any.random.domain')).toBe(true);
    expect(isAllowedIframeOrigin('http://localhost:8080')).toBe(true);
    expect(isAllowedIframeOrigin('https://specific.domain.com')).toBe(true);
    expect(isAllowedIframeOrigin('https://sub.example.com')).toBe(true);
  });

  it('should handle CSV with spaces and empty entries', () => {
    process.env.NEXT_PUBLIC_ALLOWED_ORIGINS =
      ' *.example.com , , https://test.com ,  ';

    expect(isAllowedIframeOrigin('https://sub.example.com')).toBe(true);
    expect(isAllowedIframeOrigin('https://test.com')).toBe(true);
    expect(isAllowedIframeOrigin('https://empty.com')).toBe(false);
  });

  it('should normalize origins with trailing slashes', () => {
    process.env.NEXT_PUBLIC_ALLOWED_ORIGINS = 'https://example.com/,*.test.com';

    expect(isAllowedIframeOrigin('https://example.com')).toBe(true);
    expect(isAllowedIframeOrigin('https://example.com/')).toBe(true);
    expect(isAllowedIframeOrigin('https://sub.test.com/')).toBe(true);
  });
});
