/* eslint-disable @typescript-eslint/no-explicit-any */
import { API_ROUTE } from '@/lib/constants/api';
import {
  BetData,
  GameData,
  GameResult,
  JackpotPoolData,
} from '@/lib/types/game-data';
import { get, post } from '@/lib/utils/http-utils';

export async function getJackpotBalance(
  merchantId: string,
  gameId: string,
): Promise<number | null> {
  const resp = await get<JackpotPoolData>(
    `${API_ROUTE}/jackpots`,
    [],
    new URLSearchParams({
      merchantId,
      gameId,
    }),
  );

  if (!resp.error) {
    return resp.data.balance;
  }

  return null;
}

export async function placeBet(
  merchantId: string,
  gameId: string,
  playerId: string,
  sessionId: string,
  payload: BetData,
): Promise<GameData | null> {
  const resp = await post(`${API_ROUTE}/game-rounds/bet`, {
    merchantId,
    gameId,
    playerId,
    sessionId,
    payload,
  });

  if (!resp.error) {
    console.log(`>>> Place Bet Response`, resp);
    return resp.data;
  }

  return null;
}

export async function startGame(
  merchantId: string,
  gameId: string,
  playerId: string,
  sessionId: string,
  roundId: string,
): Promise<string | null> {
  const resp = await post(`${API_ROUTE}/game-rounds/start`, {
    merchantId,
    gameId,
    playerId,
    sessionId,
    roundId,
  });

  if (!resp.error) {
    console.log(`>>> Start Game Response`, resp);
    return resp.data;
  }

  return null;
}

export async function sendGameResult(
  merchantId: string,
  gameId: string,
  playerId: string,
  sessionId: string,
  roundId: string,
  payload: any,
): Promise<GameResult | null> {
  const resp = await post(`${API_ROUTE}/game-rounds/settle`, {
    merchantId,
    gameId,
    playerId,
    sessionId,
    roundId,
    payload,
  });

  if (!resp.error) {
    console.log(`>>> Send Game Result Response`, resp);
    return resp.data;
  }

  return null;
}

export async function getPlayerBalance(
  gameSessionId: string,
): Promise<number | null> {
  const resp = await post(`${API_ROUTE}/game-rounds/balance`, {
    gameSessionId,
  });

  if (resp?.data?.balance !== undefined) {
    return resp.data.balance;
  }

  return null;
}
