import { GameID, isMiniGame } from '@/lib/types/game-type';
import { createSelector } from '@reduxjs/toolkit';

import type { RootState } from '../store';
import { isValidParams } from './params-helper';

export const selectQuery = (s: RootState) => s.query;

export const selectMerchantId = createSelector(
  selectQuery,
  (q) => q.merchantId,
);
export const selectSessionId = createSelector(selectQuery, (q) => q.sessionId);
export const selectPlayerId = createSelector(selectQuery, (q) => q.playerId);
export const selectGameSlug = createSelector(selectQuery, (q) => q.gameSlug);
export const selectGameId = createSelector(selectQuery, (q) => q.gameId);
export const selectGameUrl = createSelector(selectQuery, (q) => q.gameUrl);
export const selectLangCode = createSelector(selectQuery, (q) => q.langCode);
export const selectCurrencyCode = createSelector(
  selectQuery,
  (q) => q.currencyCode,
);
export const selectDemoMode = createSelector(selectQuery, (q) => q.demoMode);
export const selectShowDashboard = createSelector(
  selectQuery,
  (q) => q.showDashboard,
);
export const selectShowControls = createSelector(
  selectQuery,
  (q) => q.showControls,
);

export const selectValidGameLaunch = createSelector(
  selectQuery,
  (q) =>
    isValidParams(q.merchantId) &&
    isValidParams(q.sessionId) &&
    isValidParams(q.playerId) &&
    isMiniGame(q.gameId),
);

export const selectValidLeagueLaunch = createSelector(
  selectQuery,
  (q) =>
    isValidParams(q.merchantId) &&
    isValidParams(q.playerId) &&
    q.gameId.trim() !== GameID.None,
);
