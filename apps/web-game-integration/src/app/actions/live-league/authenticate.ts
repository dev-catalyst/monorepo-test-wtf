'use server';

import { post } from '@/lib/utils/http-utils';

export type AuthResult =
  | { ok: true; user: { id: string; authToken?: string; name?: string } }
  | { ok: false; error: string };

export async function authenticateLeague(
  merchantId: string,
  gameId: string,
  userId: string,
  sessionId: string,
): Promise<AuthResult | null> {
  const resp = await post('/league/auth', {
    merchantId,
    gameId,
    userId,
    sessionId,
  });

  if (!resp.error) {
    return resp.data;
  }

  return null;
}
