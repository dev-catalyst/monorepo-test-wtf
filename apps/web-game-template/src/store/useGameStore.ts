import { create } from 'zustand';

import { LatestRound, RoundStatus } from '@wtfstudios/game-client';

import {
  GameRoundState,
  RoundViewState,
  mapStatusToViewState,
} from './types/round.types';

interface InitializeData {
  currency?: string;
  sessionId?: string;
  latestRound?: LatestRound;
  balance?: number;
}

interface GameState {
  // Session state
  isLoading: boolean;
  currency: string | null;
  sessionId: string | null;
  balance: number | null;

  // Multiple rounds support
  rounds: Record<string, GameRoundState>;
  activeRoundId: string | null;
  currentViewState: RoundViewState;

  // Session actions
  setIsLoading: (isLoading: boolean) => void;
  setBalance: (balance: number) => void;
  initialize: (data: InitializeData) => void;
  reset: () => void;

  // Round actions
  startRound: (roundId: string, betAmount: number) => void;
  updateRound: (roundId: string, updates: Partial<GameRoundState>) => void;
  setAwaitingResults: (roundId: string) => void;
  completeRound: (roundId: string, winAmount: number) => void;
  removeRound: (roundId: string) => void;
  setActiveRound: (roundId: string | null) => void;

  // Selectors
  getActiveRound: () => GameRoundState | null;
  getRoundsByState: (state: RoundViewState) => GameRoundState[];
  getAllRounds: () => GameRoundState[];
  getRound: (roundId: string) => GameRoundState | null;
}

export const useGameStore = create<GameState>((set, get) => ({
  // Initial session state
  isLoading: true,
  currency: null,
  sessionId: null,
  balance: null,

  // Initial rounds state
  rounds: {},
  activeRoundId: null,
  currentViewState: RoundViewState.NO_ROUND,

  // Session actions
  setIsLoading: (isLoading) => set({ isLoading }),
  setBalance: (balance) => set({ balance }),

  initialize: (data) => {
    const rounds: Record<string, GameRoundState> = {};
    let activeRoundId: string | null = null;
    let currentViewState = RoundViewState.NO_ROUND;

    // Restore round from session recovery (when page refreshes with active round)
    if (data.latestRound) {
      const viewState = mapStatusToViewState(data.latestRound.status, false);
      rounds[data.latestRound.roundId] = {
        roundId: data.latestRound.roundId,
        viewState,
        betAmount: data.latestRound.betAmount,
        winAmount: data.latestRound.winAmount,
        backendStatus: data.latestRound.status,
        createdAt: Date.now(),
        isProcessing: false,
      };
      activeRoundId = data.latestRound.roundId;
      currentViewState = viewState;
    }

    set({
      isLoading: false,
      currency: data.currency ?? null,
      sessionId: data.sessionId ?? null,
      balance: data.balance ?? null,
      rounds,
      activeRoundId,
      currentViewState,
    });
  },

  reset: () =>
    set({
      isLoading: true,
      currency: null,
      sessionId: null,
      balance: null,
      rounds: {},
      activeRoundId: null,
      currentViewState: RoundViewState.NO_ROUND,
    }),

  // Round actions
  startRound: (roundId, betAmount) =>
    set((state) => {
      const newRound: GameRoundState = {
        roundId,
        viewState: RoundViewState.ROUND_ACTIVE,
        betAmount,
        winAmount: 0,
        backendStatus: RoundStatus.WAGERED,
        createdAt: Date.now(),
        isProcessing: false,
      };

      return {
        rounds: { ...state.rounds, [roundId]: newRound },
        activeRoundId: roundId,
        currentViewState: RoundViewState.ROUND_ACTIVE,
      };
    }),

  updateRound: (roundId, updates) =>
    set((state) => {
      const existingRound = state.rounds[roundId];
      if (!existingRound) return state;

      const updatedRound = { ...existingRound, ...updates };
      return {
        rounds: { ...state.rounds, [roundId]: updatedRound },
        currentViewState:
          state.activeRoundId === roundId
            ? updatedRound.viewState
            : state.currentViewState,
      };
    }),

  setAwaitingResults: (roundId) =>
    set((state) => {
      const existingRound = state.rounds[roundId];
      if (!existingRound) return state;

      const updatedRound: GameRoundState = {
        ...existingRound,
        viewState: RoundViewState.AWAITING_RESULTS,
        isProcessing: true,
      };

      return {
        rounds: { ...state.rounds, [roundId]: updatedRound },
        currentViewState:
          state.activeRoundId === roundId
            ? RoundViewState.AWAITING_RESULTS
            : state.currentViewState,
      };
    }),

  completeRound: (roundId, winAmount) =>
    set((state) => {
      const existingRound = state.rounds[roundId];
      if (!existingRound) return state;

      const completedRound: GameRoundState = {
        ...existingRound,
        viewState: RoundViewState.ROUND_COMPLETE,
        winAmount,
        isProcessing: false,
      };

      return {
        rounds: { ...state.rounds, [roundId]: completedRound },
        currentViewState:
          state.activeRoundId === roundId
            ? RoundViewState.ROUND_COMPLETE
            : state.currentViewState,
      };
    }),

  removeRound: (roundId) =>
    set((state) => {
      const { [roundId]: removed, ...remainingRounds } = state.rounds;
      const isActiveRemoved = state.activeRoundId === roundId;

      return {
        rounds: remainingRounds,
        activeRoundId: isActiveRemoved ? null : state.activeRoundId,
        currentViewState: isActiveRemoved
          ? RoundViewState.NO_ROUND
          : state.currentViewState,
      };
    }),

  setActiveRound: (roundId) =>
    set((state) => {
      const round = roundId ? state.rounds[roundId] : null;
      return {
        activeRoundId: roundId,
        currentViewState: round?.viewState ?? RoundViewState.NO_ROUND,
      };
    }),

  // Selectors
  getActiveRound: () => {
    const state = get();
    return state.activeRoundId
      ? (state.rounds[state.activeRoundId] ?? null)
      : null;
  },

  getRoundsByState: (viewState) => {
    const state = get();
    return Object.values(state.rounds)
      .filter((r) => r.viewState === viewState)
      .sort((a, b) => b.createdAt - a.createdAt);
  },

  getAllRounds: () => {
    const state = get();
    return Object.values(state.rounds).sort(
      (a, b) => b.createdAt - a.createdAt,
    );
  },

  getRound: (roundId) => {
    const state = get();
    return state.rounds[roundId] ?? null;
  },
}));
