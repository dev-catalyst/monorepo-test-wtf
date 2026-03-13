import { RiskLevel } from '@/lib/constants';
import { Texture } from 'pixi.js';
import { create } from 'zustand';

/* ================================
   Types
================================ */

export type FlushRoundStatus = 'pending' | 'spinning' | 'bonus' | 'completed';

export type FlushBonusType = 'poo' | 'pee' | 'phone' | 'plunger' | 'none';

export interface FlushRound {
  roundId: string;

  texture: Texture; // store texture key, not PIXI.Texture
  betAmount: number;
  outcome: number;

  maxRadius: number;
  isPoo: boolean;
  isPhone: boolean;

  status: FlushRoundStatus;
  bonusType: FlushBonusType;

  multiplier: number;
  winAmount: number;
}

interface FlushState {
  currentRisk: RiskLevel;
  betAmount: number;

  rounds: Record<string, FlushRound>;
  hasPlacedFirstBet: boolean;

  isAuto: boolean;
  autoRemaining: number;
  maxAutoPlays: number;

  setRisk: (risk: RiskLevel) => void;
  setBetAmount: (amount: number) => void;

  addRound: (roundId: string, betAmount: number, texture: Texture) => void;

  startRound: (
    roundId: string,
    multiplier: number,
    bonusType: FlushBonusType,
    texture?: Texture | null,
  ) => void;
  triggerBonus: (roundId: string, type: FlushBonusType) => void;
  completeRound: (roundId: string) => void;
  removeRound: (roundId: string) => void;

  startAutoplay: (plays: number, bet: number, risk: RiskLevel) => void;

  stopAutoplay: () => void;
  decrementAutoplay: () => void;
  incrementAutoplay: () => void;
}

/* ================================
   Store
================================ */

export const useFlushStore = create<FlushState>((set, get) => ({
  currentRisk: 'low',
  betAmount: 1,

  rounds: {},
  hasPlacedFirstBet: false,

  isAuto: false,
  autoRemaining: 0,
  maxAutoPlays: 100,

  /* ================================
     Core
  ================================ */

  setRisk: (risk) => set({ currentRisk: risk }),

  setBetAmount: (amount) => set({ betAmount: amount }),

  /* ================================
     Round Lifecycle
  ================================ */

  addRound: (roundId, betAmount, texture) =>
    set((state) => ({
      rounds: {
        ...state.rounds,
        [roundId]: {
          roundId,
          betAmount,
          outcome: 0,

          texture,
          bonusType: 'none',

          isPoo: false,
          isPhone: false,
          maxRadius: 0,

          status: 'pending',

          multiplier: 0,
          winAmount: 0,
        },
      },
      hasPlacedFirstBet: true,
    })),

  startRound: (roundId, multiplier, bonusType, texture) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status !== 'pending') return state;

      return {
        rounds: {
          ...state.rounds,
          [roundId]: {
            ...round,
            status: bonusType !== 'none' ? 'bonus' : 'spinning',
            multiplier,
            bonusType,
            texture: texture || round.texture,
          },
        },
      };
    }),

  triggerBonus: (roundId, type) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status !== 'spinning') return state;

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

  completeRound: (roundId) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status === 'completed') return state;

      return {
        rounds: {
          ...state.rounds,
          [roundId]: {
            ...round,
            winAmount: round.betAmount * round.multiplier,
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

      return {
        autoRemaining: state.autoRemaining + 1,
      };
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

/* ================================
   Selectors
================================ */

export function selectActiveFlushRounds(state: FlushState): FlushRound[] {
  return Object.values(state.rounds).filter((r) => r.status !== 'completed');
}

export function selectCanPlaceBet(state: FlushState): boolean {
  return Object.values(state.rounds).every((r) => r.status !== 'bonus');
}
