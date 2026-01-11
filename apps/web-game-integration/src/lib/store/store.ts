import { combineReducers, configureStore } from '@reduxjs/toolkit';

import authReducer, { AuthState } from './auth/authSlice';
import miniGameReducer, { MiniGameState } from './mini-game/miniGameSlice';
import type { QueryState } from './query/querySlice';
import queryReducer from './query/querySlice';

const rootReducer = combineReducers({
  query: queryReducer,
  auth: authReducer,
  miniGame: miniGameReducer,
});

export function makeStore(preloaded?: {
  query?: QueryState;
  auth?: AuthState;
  miniGame?: MiniGameState;
}) {
  return configureStore({
    reducer: rootReducer,
    preloadedState: preloaded,
    devTools: process.env.NODE_ENV !== 'production',
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
