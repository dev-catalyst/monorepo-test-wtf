import { GameID, getGameIdBySlug, getGameUrl } from '@/lib/types/game-type';
import { PayloadAction, createSlice } from '@reduxjs/toolkit';

import { boolParseParam, isValidParams } from './params-helper';

export type QueryState = {
  merchantId: string;
  playerId: string | null;
  sessionId: string | null;
  gameSlug: string | null;
  gameId: GameID | null;
  gameUrl: string | null;
  langCode: string | null;
  currencyCode: string | null;
  demoMode: boolean | null;
  showDashboard: boolean | null;
  showControls: boolean | null;
};

export function paramsToQueryState(
  input: URLSearchParams | Record<string, string | string[] | undefined>,
): QueryState {
  const get = (k: string) => {
    if (input instanceof URLSearchParams) return input.get(k) ?? undefined;
    const v = input[k];
    return Array.isArray(v) ? v[0] : v;
  };

  const merchantId = (get('merchant_id') ?? '').trim();

  // TO DO : If encrypted payload is present, decrypt the base64 params
  // const payload = get('payload') ?? '';

  const playerId = get('player_id') ?? null;
  const sessionId = get('session_id') ?? null;
  const gameSlug = get('gameSlug') ?? null;
  const langCode = get('langCode') ?? 'en_GB';
  const currencyCode = get('currency') ?? 'USD';
  const demoMode = boolParseParam(get('demoMode'), false);
  const showDashboard = boolParseParam(get('showDashboard'), false);
  const showControls = boolParseParam(get('showControls'), false);

  let gameId = (get('game_id') as GameID) ?? GameID.None;

  if (isValidParams(gameSlug)) {
    gameId = getGameIdBySlug(gameSlug);
  }

  const gameUrl = getGameUrl(gameId);

  return {
    merchantId,
    playerId,
    sessionId,
    gameSlug,
    gameId,
    gameUrl,
    langCode,
    currencyCode,
    demoMode,
    showDashboard,
    showControls,
  };
}

export const initialQueryState: QueryState = {
  merchantId: '',
  playerId: null,
  sessionId: null,
  gameSlug: null,
  gameId: null,
  gameUrl: null,
  langCode: 'en_GB',
  currencyCode: 'USD',
  demoMode: false,
  showDashboard: false,
  showControls: false,
};

const querySlice = createSlice({
  name: 'query',
  initialState: initialQueryState,
  reducers: {
    setFromParams: (_state, action: PayloadAction<QueryState>) =>
      action.payload,
  },
});

export const { setFromParams } = querySlice.actions;
export default querySlice.reducer;
