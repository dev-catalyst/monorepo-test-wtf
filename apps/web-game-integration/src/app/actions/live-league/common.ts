'use client';

import { post } from '@/lib/utils/http-utils';

export interface BetPayload {
  betAmount: number;
  raceId: string;
  selectedOptionId: number;
  gameSlug: string;
}

export async function placeBetOnLeague(
  merchantId: string,
  gameId: string,
  playerId: string,
  sessionId: string,
  payload: BetPayload,
) {
  const resp = await post('/live-league-round/bet', {
    merchantId,
    gameId,
    playerId,
    sessionId,
    payload,
  });

  if (!resp.error) {
    return resp.data;
  }

  return null;
}
