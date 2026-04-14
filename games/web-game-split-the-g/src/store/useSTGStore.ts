import type { STGGameConfig, STGRound } from '@/lib/types';
import { create } from 'zustand';

/* ================================
   State Interface
================================ */

interface STGState {
  betAmount: number;
  rounds: Record<string, STGRound>;

  setBetAmount: (amount: number) => void;

  addRound: (roundId: string, betAmount: number) => void;
  startRound: (
    roundId: string,
    multiplier: number,
    outcome: string,
    gameConfig: STGGameConfig,
  ) => void;
  completeRound: (roundId: string) => void;
  removeRound: (roundId: string) => void;
}

/* ================================
   Store
================================ */

export const useSTGStore = create<STGState>((set) => ({
  betAmount: 1,
  rounds: {},

  setBetAmount: (amount) => set({ betAmount: amount }),

  /* ================================
     Round Lifecycle
  ================================ */

  addRound: (roundId, betAmount) =>
    set((state) => ({
      rounds: {
        ...state.rounds,
        [roundId]: {
          roundId,
          betAmount,
          status: 'pending',
          multiplier: 0,
          winAmount: 0,
          outcome: '',
          gameConfig: null,
        },
      },
    })),

  startRound: (roundId, multiplier, outcome, gameConfig) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status !== 'pending') return state;

      return {
        rounds: {
          ...state.rounds,
          [roundId]: {
            ...round,
            status: 'drinking',
            multiplier,
            outcome,
            gameConfig,
          },
        },
      };
    }),

  completeRound: (roundId) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status !== 'drinking') return state;

      return {
        rounds: {
          ...state.rounds,
          [roundId]: {
            ...round,
            status: 'completed',
            winAmount: round.betAmount * round.multiplier,
          },
        },
      };
    }),

  removeRound: (roundId) =>
    set((state) => {
      const { [roundId]: _, ...rest } = state.rounds;
      return { rounds: rest };
    }),
}));

/* ================================
   Selector Memoizer
================================ */

function memoizeSelector<T>(
  selector: (state: STGState) => T,
): (state: STGState) => T {
  let lastRounds: STGState['rounds'] | null = null;
  let lastResult: T;

  return (state: STGState) => {
    if (state.rounds === lastRounds) {
      return lastResult;
    }

    lastRounds = state.rounds;
    lastResult = selector(state);

    return lastResult;
  };
}

/* ================================
   Selectors
================================ */

export const selectActiveRound = memoizeSelector(
  (state: STGState): STGRound | undefined => {
    const rounds = state.rounds;

    for (const id in rounds) {
      const round = rounds[id];
      if (round.status === 'drinking') {
        return round;
      }
    }

    return undefined;
  },
);

export const selectCompletedRounds = memoizeSelector(
  (state: STGState): STGRound[] => {
    const result: STGRound[] = [];
    const rounds = state.rounds;

    for (const id in rounds) {
      const round = rounds[id];
      if (round.status === 'completed') {
        result.push(round);
      }
    }

    return result;
  },
);

export function selectCanPlaceBet(state: STGState): boolean {
  const rounds = state.rounds;

  for (const id in rounds) {
    const r = rounds[id];
    if (r.status === 'pending' || r.status === 'drinking') return false;
  }

  return true;
}
