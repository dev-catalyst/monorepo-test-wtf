import { SetMetadata, UseInterceptors, applyDecorators } from '@nestjs/common';

import { RateLimitInterceptor } from '../interceptors/rate-limit.interceptor';

export const RATE_LIMIT_METADATA_KEY = 'RATE_LIMIT';

export interface RateLimitMetadata {
  /**
   * When true, rate-limits by client IP instead of session context.
   * Use for unauthenticated endpoints (e.g. authenticate).
   * Defaults to false.
   */
  useIp?: boolean;
  /**
   * Max requests per IP per window (only used when `useIp: true`).
   * Falls back to RATE_LIMIT_IP_LIMIT env var (default: 30).
   */
  ipLimit?: number;
  /**
   * Max requests per player (within a merchant) per window.
   * Falls back to RATE_LIMIT_PLAYER_LIMIT env var (default: 60).
   */
  playerLimit?: number;
  /**
   * Max requests across all players for a merchant per endpoint per window.
   * Falls back to RATE_LIMIT_MERCHANT_LIMIT env var (default: 600).
   */
  merchantLimit?: number;
  /**
   * Global cap across all endpoints for a merchant per window.
   * Falls back to RATE_LIMIT_MERCHANT_GLOBAL_LIMIT env var (default: 1000).
   */
  merchantGlobalLimit?: number;
  /**
   * Sliding window size in seconds.
   * Falls back to RATE_LIMIT_WINDOW_SEC env var (default: 60).
   */
  windowSec?: number;
}

/**
 * Applies sliding-window rate limiting per merchant and per player.
 *
 * For authenticated endpoints, must be declared **above** `@ValidateSessionHash()`
 * so the session interceptor runs first and populates the CLS context.
 *
 * For unauthenticated endpoints, use `{ useIp: true }` — no session required.
 * Place it **above** all other decorators so it runs first.
 *
 * Limits fall back to environment variables when not explicitly set:
 * - `RATE_LIMIT_PLAYER_LIMIT` (default: 60)
 * - `RATE_LIMIT_MERCHANT_LIMIT` (default: 600)
 * - `RATE_LIMIT_MERCHANT_GLOBAL_LIMIT` (default: 1000)
 * - `RATE_LIMIT_IP_LIMIT` (default: 30, used when `useIp: true`)
 * - `RATE_LIMIT_WINDOW_SEC` (default: 60)
 *
 * @example authenticated
 * ```ts
 * @RateLimit()
 * @ValidateSessionHash()
 * async play() { ... }
 * ```
 *
 * @example unauthenticated
 * ```ts
 * @RateLimit({ useIp: true })
 * async authenticate() { ... }
 * ```
 */
export function RateLimit(options: RateLimitMetadata = {}) {
  return applyDecorators(
    SetMetadata<string, RateLimitMetadata>(RATE_LIMIT_METADATA_KEY, options),
    UseInterceptors(RateLimitInterceptor),
  );
}
