import { API } from './axios';

const ADMIN_API_KEY = process.env.ADMIN_API_KEY ?? 'admin-api-key';

function adminHeaders() {
  return { 'x-admin-api-key': ADMIN_API_KEY };
}

/**
 * Lifts all active shutdowns via the API, which triggers Kafka events
 * that clear the Redis shutdown cache entries.
 */
export async function liftAllActiveShutdownsViaApi(): Promise<void> {
  try {
    const active = await API.get('/shutdowns', { headers: adminHeaders() });
    for (const s of active.data) {
      try {
        await API.put(
          '/shutdowns',
          {
            level: s.level,
            ...(s.gameId ? { gameId: s.gameId } : {}),
            ...(s.merchantId ? { merchantId: s.merchantId } : {}),
          },
          { headers: adminHeaders() },
        );
      } catch {
        /* already lifted or not found */
      }
    }
  } catch {
    /* ignore */
  }

  // Allow Kafka consumer to process SHUTDOWN_LIFTED events
  await new Promise((r) => setTimeout(r, 500));
}
