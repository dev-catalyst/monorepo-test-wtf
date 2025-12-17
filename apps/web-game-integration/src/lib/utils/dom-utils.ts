export const normalizeOrigin = (url: string) => {
  // Remove trailing slashes from base without regex
  if (!url) return url;
  let end = url.length;
  while (end > 0 && url[end - 1] === '/') {
    end--;
  }

  return url.slice(0, end);
};

/**
 * Checks if an origin is allowed based on the CSV list in NEXT_PUBLIC_ALLOWED_ORIGINS
 * Supports wildcard patterns:
 * - "*" allows all origins
 * - "*.domain.com" allows subdomains and the domain itself
 * - Exact matches for specific domains
 * @param origin - The origin URL to check
 * @returns true if the origin is allowed, false otherwise
 */
export function isAllowedIframeOrigin(origin: string): boolean {
  if (!origin) return false;

  // Get allowed origins from environment variable
  const allowedOriginsEnv = process.env.NEXT_PUBLIC_ALLOWED_ORIGINS || '';

  // Parse CSV and normalize origins
  const allowedOrigins = allowedOriginsEnv
    .split(',')
    .map((o) => o.trim())
    .filter((o) => o.length > 0);

  const normalizedOrigin = normalizeOrigin(origin);

  // Helper to check wildcard patterns like "*.domain.com"
  const matchesWildcard = (pattern: string, candidate: string): boolean => {
    const domain = pattern.slice(2); // Remove "*."
    try {
      const urlObj = new URL(candidate);
      const hostname = urlObj.hostname;
      const protocol = urlObj.protocol;
      if (protocol !== 'https:' && protocol !== 'http:') return false;
      if (hostname === domain) return true;
      return (
        hostname.length > domain.length + 1 && hostname.endsWith(`.${domain}`)
      );
    } catch {
      // Invalid URL, cannot match wildcard
      return false;
    }
  };

  // Check each allowed origin pattern
  for (const allowedOrigin of allowedOrigins) {
    if (allowedOrigin === '*') {
      // Handle universal wildcard - allow all origins
      return true;
    }

    if (allowedOrigin.startsWith('*.')) {
      if (matchesWildcard(allowedOrigin, normalizedOrigin)) {
        return true;
      }
      continue;
    }

    if (normalizeOrigin(allowedOrigin) === normalizedOrigin) {
      // Exact match for non-wildcard patterns
      return true;
    }
  }

  return false;
}

/**
 * Converts a query string (created by toQueryString) back to a flat Record<string, string>.
 * Preserves bracket notation for nested objects/arrays as flat keys (e.g., "filters[type]"), rather than reconstructing nested objects.
 *
 * @param queryString - The query string to parse (with or without leading '?')
 * @returns Flat record with all parameters as strings
 *
 * @example
 * ```
 * Utilities.fromQueryString("id=123&name=test&active=true")
 * // Returns: { id: "123", name: "test", active: "true" }
 *
 * Utilities.fromQueryString("filters[type]=game&filters[status]=active")
 * // Returns: { "filters[type]": "game", "filters[status]": "active" }
 * ```
 */
export function fromQueryString(queryString: string): Record<string, string> {
  // Remove leading '?' if present
  const cleanQuery = queryString.startsWith('?')
    ? queryString.slice(1)
    : queryString;
  const params = new URLSearchParams(cleanQuery);
  const result: Record<string, string> = {};

  for (const [key, value] of params.entries()) {
    result[key] = value;
  }

  return result;
}
