/* eslint-disable @typescript-eslint/no-explicit-any */
import { BetData, GameData, GameResult } from '@/lib/types/game-data';
import { get, post } from '@/lib/utils/http-utils';

export async function getJackpotBalance(
  merchantId: string,
  gameId: string,
  userId: string,
  sessionId: string,
): Promise<number | null> {
  const resp = (await get(
    '/jackpots',
    [],
    new URLSearchParams({
      merchantId,
      gameId,
      userId,
      sessionId,
    }),
  )) as { error?: boolean; data?: any };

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
  const resp = await post('/game-rounds/bet', {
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
  const resp = await post('/game-rounds/start', {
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
  const resp = await post('/game-rounds/settle', {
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
