/* eslint-disable @typescript-eslint/no-explicit-any */
import { BetData, GameData, GameResult } from '@/lib/types/game-data';
import { post } from '@/lib/utils/http-utils';

export async function getJackpotBalance(
  merchantId: string,
  gameId: string,
  userId: string,
  sessionId: string,
): Promise<number | null> {
  const resp = await post('/game/jackpot-pool', {
    merchantId,
    gameId,
    userId,
    sessionId,
  });

  if (!resp.error) {
    return Number.parseFloat(resp.data.value);
  }

  return null; // debug: 1000;
}

export async function placeBet(
  merchantId: string,
  gameId: string,
  userId: string,
  sessionId: string,
  payload: BetData,
): Promise<GameData | null> {
  const resp = await post('/game/place-bet', {
    merchantId,
    gameId,
    userId,
    sessionId,
    payload,
  });

  if (!resp.error) {
    return resp.data;
  }

  return null;
}

export async function startGame(
  merchantId: string,
  gameId: string,
  userId: string,
  sessionId: string,
  roundId: string,
): Promise<string | null> {
  const resp = await post('/game/start', {
    merchantId,
    gameId,
    userId,
    sessionId,
    roundId,
  });

  if (!resp.error) {
    return resp.data;
  }

  return null;
}

export async function sendGameResult(
  merchantId: string,
  gameId: string,
  userId: string,
  sessionId: string,
  roundId: string,
  payload: any,
): Promise<GameResult | null> {
  const resp = await post('/game/settle', {
    merchantId,
    gameId,
    userId,
    sessionId,
    roundId,
    payload,
  });

  if (!resp.error) {
    return resp.data;
  }

  return null;
}
