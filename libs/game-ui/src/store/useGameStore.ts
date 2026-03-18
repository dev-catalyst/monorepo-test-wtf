import { create } from 'zustand';

import { type RiskLevelBetLimits } from '@wtfstudios/common';

export interface InitializeData {
  currency?: string;
  sessionId?: string;
  balance?: number;
  betLimits?: RiskLevelBetLimits;
}

export interface GameState {
  // Session state
  isLoading: boolean;
  currency: string | null;
  sessionId: string | null;
  balance: number | null;
  betLimits: RiskLevelBetLimits | null;

  setIsLoading: (isLoading: boolean) => void;
  setBalance: (balance: number) => void;

  initialize: (data: InitializeData) => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  // Initial session state
  isLoading: true,
  currency: null,
  sessionId: null,
  balance: null,
  betLimits: null,

  // Session actions
  setIsLoading: (isLoading: boolean) => set({ isLoading }),
  setBalance: (balance: number) => set({ balance }),

  initialize: (data: InitializeData) => {
    set({
      isLoading: false,
      currency: data.currency ?? null,
      sessionId: data.sessionId ?? null,
      balance: data.balance ?? null,
      betLimits: data.betLimits ?? null,
    });
  },

  reset: () =>
    set({
      isLoading: true,
      currency: null,
      sessionId: null,
      balance: null,
      betLimits: null,
    }),
}));
