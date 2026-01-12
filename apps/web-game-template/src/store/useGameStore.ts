import { create } from 'zustand';

import { LatestRound } from '@wtfstudios/game-client';

interface GameState {
  isLoading: boolean;
  currency: string | null;
  sessionId: string | null;
  latestRound: LatestRound | null;
  balance: number | null;
  setIsLoading: (isLoading: boolean) => void;
  setBalance: (balance: number) => void;
  initialize: (data: {
    currency?: string;
    sessionId?: string;
    latestRound?: LatestRound;
    balance?: number;
  }) => void;
  reset: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  isLoading: true,
  currency: null,
  sessionId: null,
  latestRound: null,
  balance: null,
  setIsLoading: (isLoading) => set({ isLoading }),
  setBalance: (balance) => set({ balance }),
  initialize: (data) =>
    set({
      isLoading: false,
      currency: data.currency,
      sessionId: data.sessionId,
      latestRound: data.latestRound ?? null,
      balance: data.balance ?? null,
    }),
  reset: () =>
    set({
      isLoading: true,
      currency: null,
      sessionId: null,
      latestRound: null,
      balance: null,
    }),
}));
