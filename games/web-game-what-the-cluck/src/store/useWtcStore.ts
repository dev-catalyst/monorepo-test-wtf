import { create } from 'zustand';

/* ================================
   Types
================================ */

export type AnimalType =
  | 'chicken'
  | 'duck'
  | 'pig'
  | 'cow'
  | 'sheep'
  | 'cat'
  | 'dog'
  | 'horse';

export type WTCRoundStatus = 'pending' | 'warmup' | 'racing' | 'completed';

export interface WTCRound {
  roundId: string;
  betAmount: number;
  selectedAnimal: AnimalType | null;
  positions: number[]; // progress [0,1] per racer: [human, bot0..bot6]
  multiplier: number;
  winAmount: number;
  status: WTCRoundStatus;
}

interface WTCState {
  balance: number;
  betAmount: number;
  selectedAnimal: AnimalType | null;
  mlConfidence: number; // 0–1, from ML model inference
  botPositions: number[]; // 7 bots, progress 0–1
  rounds: Record<string, WTCRound>;

  setBalance: (balance: number) => void;
  setBetAmount: (amount: number) => void;
  setSelectedAnimal: (animal: AnimalType | null) => void;
  setMlConfidence: (confidence: number) => void;
  setBotPositions: (positions: number[]) => void;

  addRound: (roundId: string, betAmount: number) => void;
  startWarmup: (roundId: string) => void;
  startRace: (roundId: string) => void;
  completeRound: (
    roundId: string,
    multiplier: number,
    winAmount: number,
  ) => void;
  removeRound: (roundId: string) => void;
}

/* ================================
   Store
================================ */

export const useWtcStore = create<WTCState>((set, get) => ({
  balance: 0,
  betAmount: 1,
  selectedAnimal: null,
  mlConfidence: 0,
  botPositions: [],
  rounds: {},

  /* ================================
     Setters
  ================================ */

  setBalance: (balance) => set({ balance }),

  setBetAmount: (amount) => set({ betAmount: amount }),

  setSelectedAnimal: (animal) => set({ selectedAnimal: animal }),

  setMlConfidence: (confidence) => set({ mlConfidence: confidence }),

  setBotPositions: (positions) => set({ botPositions: positions }),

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
          selectedAnimal: get().selectedAnimal,
          positions: [],
          multiplier: 0,
          winAmount: 0,
          status: 'pending',
        },
      },
    })),

  startWarmup: (roundId) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status !== 'pending') return state;

      return {
        rounds: {
          ...state.rounds,
          [roundId]: { ...round, status: 'warmup' },
        },
      };
    }),

  startRace: (roundId) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status !== 'warmup') return state;

      return {
        rounds: {
          ...state.rounds,
          [roundId]: { ...round, status: 'racing' },
        },
      };
    }),

  completeRound: (roundId, multiplier, winAmount) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round || round.status === 'completed') return state;

      return {
        rounds: {
          ...state.rounds,
          [roundId]: { ...round, multiplier, winAmount, status: 'completed' },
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
  selector: (state: WTCState) => T,
): (state: WTCState) => T {
  let lastRounds: WTCState['rounds'] | null = null;
  let lastResult: T;

  return (state: WTCState) => {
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

export const selectPendingWTCRounds = memoizeSelector((state: WTCState) => {
  const result: WTCRound[] = [];
  const rounds = state.rounds;

  for (const id in rounds) {
    if (rounds[id].status === 'pending') {
      result.push(rounds[id]);
    }
  }

  return result;
});

export const selectActiveWTCRounds = memoizeSelector((state: WTCState) => {
  const result: WTCRound[] = [];
  const rounds = state.rounds;

  for (const id in rounds) {
    const status = rounds[id].status;
    if (status === 'warmup' || status === 'racing') {
      result.push(rounds[id]);
    }
  }

  return result;
});

export const selectCompletedWTCRounds = memoizeSelector((state: WTCState) => {
  const result: WTCRound[] = [];
  const rounds = state.rounds;

  for (const id in rounds) {
    if (rounds[id].status === 'completed') {
      result.push(rounds[id]);
    }
  }

  return result;
});

export function selectCurrentRace(state: WTCState): WTCRound | null {
  const rounds = state.rounds;

  for (const id in rounds) {
    const status = rounds[id].status;
    if (status === 'warmup' || status === 'racing') {
      return rounds[id];
    }
  }

  return null;
}
