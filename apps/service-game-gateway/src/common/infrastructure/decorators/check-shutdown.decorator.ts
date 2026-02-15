import { UseInterceptors, applyDecorators } from '@nestjs/common';

import { ShutdownInterceptor } from '../interceptors/shutdown.interceptor';

/**
 * Checks for active shutdowns before allowing the request to proceed.
 * Throws `EmergencyShutdownException` if a shutdown is active at the system,
 * game, merchant, or game+merchant level.
 *
 * Must be used together with `@ValidateSessionHash()` since it depends on
 * the session context (gameId, merchantId) being populated.
 *
 * @example
 * ```ts
 * @ValidateSessionHash()
 * @CheckShutdown()
 * async handleRequest() { ... }
 * ```
 */
export function CheckShutdown() {
  return applyDecorators(UseInterceptors(ShutdownInterceptor));
}
