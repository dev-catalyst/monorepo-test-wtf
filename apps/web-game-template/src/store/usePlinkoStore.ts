import { create } from 'zustand';

export interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface PlinkoRound {
  roundId: string;
  betAmount: number;
  status: 'pending' | 'dropping' | 'landed' | 'completed';
  ball: BallState;
  targetSlot: number | null;
  multiplier: number | null;
  slotIndex: number | null;
  winAmount: number | null;
  createdAt: number;
}

export interface PlinkoConfig {
  maxConcurrentRounds: number;
}

interface PlinkoState {
  config: PlinkoConfig;
  rounds: Record<string, PlinkoRound>;

  setConfig: (config: Partial<PlinkoConfig>) => void;
  addRound: (roundId: string, betAmount: number) => void;
  startDrop: (roundId: string, targetSlot: number, multiplier: number) => void;
  updateBall: (roundId: string, ball: BallState) => void;
  landRound: (roundId: string, slotIndex: number) => void;
  completeRound: (roundId: string, winAmount: number) => void;
  removeRound: (roundId: string) => void;
}

export const usePlinkoStore = create<PlinkoState>((set) => ({
  config: { maxConcurrentRounds: 1 },
  rounds: {},

  setConfig: (partial) =>
    set((state) => ({
      config: { ...state.config, ...partial },
    })),

  addRound: (roundId, betAmount) =>
    set((state) => ({
      rounds: {
        ...state.rounds,
        [roundId]: {
          roundId,
          betAmount,
          status: 'pending',
          ball: { x: 0, y: 0, vx: 0, vy: 0 },
          targetSlot: null,
          multiplier: null,
          slotIndex: null,
          winAmount: null,
          createdAt: Date.now(),
        },
      },
    })),

  startDrop: (roundId, targetSlot, multiplier) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round) return state;
      return {
        rounds: {
          ...state.rounds,
          [roundId]: { ...round, status: 'dropping', targetSlot, multiplier },
        },
      };
    }),

  updateBall: (roundId, ball) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round) return state;
      return {
        rounds: {
          ...state.rounds,
          [roundId]: { ...round, ball },
        },
      };
    }),

  landRound: (roundId, slotIndex) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round) return state;
      return {
        rounds: {
          ...state.rounds,
          [roundId]: { ...round, status: 'landed', slotIndex },
        },
      };
    }),

  completeRound: (roundId, winAmount) =>
    set((state) => {
      const round = state.rounds[roundId];
      if (!round) return state;
      return {
        rounds: {
          ...state.rounds,
          [roundId]: { ...round, status: 'completed', winAmount },
        },
      };
    }),

  removeRound: (roundId) =>
    set((state) => {
      const { [roundId]: _, ...rest } = state.rounds;
      return { rounds: rest };
    }),
}));

export function selectActiveRounds(state: PlinkoState): PlinkoRound[] {
  return Object.values(state.rounds).filter((r) => r.status !== 'completed');
}

export function selectCanPlaceBet(state: PlinkoState): boolean {
  const active = Object.values(state.rounds).filter(
    (r) => r.status !== 'completed',
  );
  return active.length < state.config.maxConcurrentRounds;
}
