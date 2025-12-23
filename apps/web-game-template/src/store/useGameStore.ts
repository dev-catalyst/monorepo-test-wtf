import { create } from 'zustand';

interface GameState {
  isLoading: boolean;
  currency: string | null;
  gameId: string | null;
  playerId: string | null;
  merchantId: string | null;
  sessionId: string | null;
  setIsLoading: (isLoading: boolean) => void;
  initialize: (data: {
    currency?: string;
    gameId?: string;
    playerId?: string;
    merchantId?: string;
    sessionId?: string;
  }) => void;
  reset: () => void;
}

export const useGameStore = create<GameState>((set) => ({
  isLoading: true,
  currency: null,
  gameId: null,
  playerId: null,
  merchantId: null,
  sessionId: null,
  setIsLoading: (isLoading) => set({ isLoading }),
  initialize: (data) =>
    set({
      isLoading: false,
      currency: data.currency,
      gameId: data.gameId,
      playerId: data.playerId,
      merchantId: data.merchantId,
      sessionId: data.sessionId,
    }),
  reset: () =>
    set({
      isLoading: true,
      currency: null,
      gameId: null,
      playerId: null,
      merchantId: null,
      sessionId: null,
    }),
}));
