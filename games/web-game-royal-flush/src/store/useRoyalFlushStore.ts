import { RiskLevel } from '@/lib/constants';
import { create } from 'zustand';

/* ================================
   Types
================================ */

export type FlushRoundStatus = 'pending' | 'spinning' | 'bonus' | 'completed';

export type FlushBonusType = 'poo' | 'pee' | 'phone' | 'plunger' | null;

export interface FlushRound {
  roundId: string;
  betAmount: number;
  // risk: RiskLevel;

  multiplier: number | null;
  winAmount: number | null;

  status: FlushRoundStatus;
  bonusType: FlushBonusType;

  createdAt: number;
}

export interface FlushConfig {
  maxConcurrentRounds: number;
  allowMultipleRounds: boolean;
}

interface FlushState {
  /* ================================
     Config
  ================================ */

  config: FlushConfig;

  /* ================================
     Core Controls
  ================================ */

  currentRisk: RiskLevel;
  betAmount: number;

  /* ================================
     Rounds
  ================================ */

  rounds: Record<string, FlushRound>;

  /* ================================
     Autoplay
  ================================ */

  isAuto: boolean;
  autoRemaining: number;
  maxAutoPlays: number;

  /* ================================
     Actions
  ================================ */

  setConfig: (config: Partial<FlushConfig>) => void;

  setRisk: (risk: RiskLevel) => void;
  setBetAmount: (amount: number) => void;

  addRound: (roundId: string, betAmount: number) => void;
  startRound: (roundId: string) => void;
  triggerBonus: (roundId: string, type: FlushBonusType) => void;
  completeRound: (roundId: string, multiplier: number) => void;
  removeRound: (roundId: string) => void;

  startAutoplay: (plays: number, bet: number, risk: RiskLevel) => void;
  stopAutoplay: () => void;
  decrementAutoplay: () => void;
}

/* ================================
   Store
================================ */

export const useFlushStore = create<FlushState>((set, get) => ({
  /* ================================
     Initial State
  ================================ */

  config: {
    maxConcurrentRounds: 1,
    allowMultipleRounds: false,
  },

  currentRisk: 'low',
  betAmount: 1,

  rounds: {},

  isAuto: false,
  autoRemaining: 0,
  maxAutoPlays: 100,

  /* ================================
     Config
  ================================ */

  setConfig: (partial) =>
    set((state) => ({
      config: { ...state.config, ...partial },
    })),

  /* ================================
     Core UI
  ================================ */

  setRisk: (risk) => set({ currentRisk: risk }),

  setBetAmount: (amount) => set({ betAmount: amount }),

  /* ================================
     Round Lifecycle
  ================================ */

  addRound: (roundId, betAmount) =>
    set((state) => {
      const activeRounds = Object.values(state.rounds).filter(
        (r) => r.status !== 'completed',
      );

      if (!state.config.allowMultipleRounds && activeRounds.length > 0) {
        return state;
      }

      if (activeRounds.length >= state.config.maxConcurrentRounds) {
        return state;
      }

      return {
        rounds: {
          ...state.rounds,
          [roundId]: {
            roundId,
            betAmount,
            multiplier: null,
            winAmount: null,
            status: 'pending',
            bonusType: null,
            createdAt: Date.now(),
          },
        },
      };
    }),

  startRound: (roundId) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status !== 'pending') return state;

      return {
        rounds: {
          ...state.rounds,
          [roundId]: { ...round, status: 'spinning' },
        },
      };
    }),

  triggerBonus: (roundId, type) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status !== 'spinning') return state;

      // Only ONE bonus round allowed at a time
      const bonusActive = Object.values(state.rounds).some(
        (r) => r.status === 'bonus',
      );

      if (bonusActive) return state;

      return {
        rounds: {
          ...state.rounds,
          [roundId]: {
            ...round,
            status: 'bonus',
            bonusType: type,
          },
        },
      };
    }),

  completeRound: (roundId, multiplier) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status === 'completed') return state;

      return {
        rounds: {
          ...state.rounds,
          [roundId]: {
            ...round,
            multiplier,
            winAmount: round.betAmount * multiplier,
            status: 'completed',
          },
        },
      };
    }),

  removeRound: (roundId) =>
    set((state) => {
      const { [roundId]: _, ...rest } = state.rounds;
      return { rounds: rest };
    }),

  /* ================================
     Autoplay
  ================================ */

  startAutoplay: (plays, bet, risk) =>
    set((state) => ({
      isAuto: true,
      autoRemaining: Math.min(plays, state.maxAutoPlays),
      betAmount: bet,
      currentRisk: risk,
    })),

  stopAutoplay: () =>
    set({
      isAuto: false,
      autoRemaining: 0,
    }),

  incrementAutoplay: () =>
    set((state) => {
      if (!state.isAuto) return state;

      const remaining = state.autoRemaining + 1;

      if (remaining <= 0) {
        return { isAuto: false, autoRemaining: 0 };
      }

      return { autoRemaining: remaining };
    }),
  decrementAutoplay: () =>
    set((state) => {
      if (!state.isAuto) return state;

      const remaining = state.autoRemaining - 1;

      if (remaining <= 0) {
        return { isAuto: false, autoRemaining: 0 };
      }

      return { autoRemaining: remaining };
    }),
}));

export function selectActiveFlushRounds(state: FlushState): FlushRound[] {
  return Object.values(state.rounds).filter((r) => r.status !== 'completed');
}
export function selectCanPlaceBet(state: FlushState) {
  return Object.values(state.rounds).every((r) => r.status !== 'bonus');
}
