'use server';

import { GameID } from '@/lib/types/game-type';
import { post } from '@/lib/utils/http-utils';

export type AuthResult =
  | { ok: true; user: { id: string; authToken?: string; name?: string } }
  | { ok: false; error: string };

export async function authenticateLeague(
  merchantId: string,
  gameId: GameID,
  playerId: string,
  sessionId: string,
): Promise<AuthResult | null> {
  const resp = await post('/live-league-round/user', {
    merchantId,
    gameId,
    userId: playerId,
    sessionId,
  });

  if (!resp.error) {
    return resp.data;
  }

  return null;
}
