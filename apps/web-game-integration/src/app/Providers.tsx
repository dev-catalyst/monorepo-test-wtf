'use client';

import React, { useRef } from 'react';
import { Provider } from 'react-redux';

import type { AuthState } from '@/lib/store/auth/authSlice';
import type { MiniGameState } from '@/lib/store/mini-game/miniGameSlice';
import type { QueryState } from '@/lib/store/query/querySlice';
import { makeStore } from '@/lib/store/store';

type ProvidersProps = Readonly<{
  children: React.ReactNode;
  initialQueryState: QueryState;
  initialAuthState: AuthState;
  initialMiniGameState: MiniGameState;
}>;

export default function Providers({
  children,
  initialQueryState,
  initialAuthState,
  initialMiniGameState,
}: ProvidersProps) {
  const storeRef = useRef(
    makeStore({
      query: initialQueryState,
      auth: initialAuthState,
      miniGame: initialMiniGameState,
    }),
  );

  return <Provider store={storeRef.current}>{children}</Provider>;
}
