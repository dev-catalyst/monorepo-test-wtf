import { RiskLevel } from '@/lib/constants';
import { Texture } from 'pixi.js';
import { create } from 'zustand';

/* ================================
   Types
================================ */

export type LadyboyRoundStatus = 'pending' | 'spinning' | 'bonus' | 'completed';

export type LadyboyBonusType =
  | 'bonus1'
  | 'bonus2'
  | 'bonus3'
  | 'bonus4'
  | 'none';

export interface LadyboyRound {
  roundId: string;

  texture: Texture;
  betAmount: number;
  outcome: number;

  maxRadius: number;
  isSpecial: boolean;

  status: LadyboyRoundStatus;
  bonusType: LadyboyBonusType;

  multiplier: number;
  winAmount: number;
}

export type DoorState = {
  index: number;
  multiplier: number;
  isOpen: boolean;
  isWin: boolean | null;
  isLastDoor: boolean;
};

export type GameState = 'idle' | 'playing' | 'completed';

interface LadyboyState {
  currentRisk: RiskLevel;
  betAmount: number;

  rounds: Record<string, LadyboyRound>;
  hasPlacedFirstBet: boolean;

  isAuto: boolean;
  autoRemaining: number;
  maxAutoPlays: number;
  autoCashOutDoor: number | null;

  // Door game state
  doors: DoorState[];
  currentDoorIndex: number;
  gameState: GameState;
  isGameInProgress: boolean; // Track if game round is active
  currentMultiplier: number; // Current multiplier for potential win
  currentWinAmount: number; // Accumulated win amount
  isAnimating: boolean; // Track if door animation is playing
  showWinnerPopup: boolean; // Show winner popup
  winnerAmount: number; // Amount won to display in popup

  setRisk: (risk: RiskLevel) => void;
  setBetAmount: (amount: number) => void;

  addRound: (roundId: string, betAmount: number, texture: Texture) => void;

  startRound: (
    roundId: string,
    multiplier: number,
    bonusType: LadyboyBonusType,
    texture?: Texture | null,
  ) => void;
  triggerBonus: (roundId: string, type: LadyboyBonusType) => void;
  completeRound: (roundId: string) => void;
  removeRound: (roundId: string) => void;

  startAutoplay: (
    plays: number,
    bet: number,
    risk: RiskLevel,
    cashOutDoor?: number,
  ) => void;

  stopAutoplay: () => void;
  decrementAutoplay: () => void;
  incrementAutoplay: () => void;

  // Door game actions
  initializeDoors: (multipliers: number[]) => void;
  openNextDoor: (isWin: boolean) => void;
  resetGame: () => void;
  startGameRound: () => void; // Start a new game round
  cashOut: () => void; // Cash out current winnings
  setAnimating: (isAnimating: boolean) => void; // Set animation state
  showWinner: (amount: number) => void; // Show winner popup
  hideWinner: () => void; // Hide winner popup
}

/* ================================
   Store
================================ */

export const useLadyboyStore = create<LadyboyState>((set, get) => ({
  currentRisk: 'low',
  betAmount: 1,

  rounds: {},
  hasPlacedFirstBet: false,

  isAuto: false,
  autoRemaining: 0,
  maxAutoPlays: 100,
  autoCashOutDoor: null,

  // Door game state
  doors: [],
  currentDoorIndex: 0,
  gameState: 'idle',
  isGameInProgress: false,
  currentMultiplier: 0,
  currentWinAmount: 0,
  isAnimating: false,
  showWinnerPopup: false,
  winnerAmount: 0,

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

          isSpecial: false,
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
            status: 'spinning',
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

  startAutoplay: (plays, bet, risk, cashOutDoor) =>
    set((state) => ({
      isAuto: true,
      autoRemaining: Math.min(plays, state.maxAutoPlays),
      betAmount: bet,
      currentRisk: risk,
      autoCashOutDoor: cashOutDoor ?? null,
    })),

  stopAutoplay: () =>
    set({
      isAuto: false,
      autoRemaining: 0,
      autoCashOutDoor: null,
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

      // Keep isAuto true even at 0 — finalization effect will
      // set isAuto=false once the winner popup is dismissed.
      return { autoRemaining: Math.max(0, remaining) };
    }),

  /* ================================
     Door Game Actions
  ================================ */

  initializeDoors: (multipliers) =>
    set({
      doors: multipliers.map((multiplier, index) => ({
        index,
        multiplier,
        isOpen: false,
        isWin: null,
        isLastDoor: index === multipliers.length - 1,
      })),
      currentDoorIndex: 0,
      gameState: 'idle',
    }),

  openNextDoor: (isWin) =>
    set((state) => {
      const currentIndex = state.currentDoorIndex;
      const newDoors = [...state.doors];

      if (newDoors[currentIndex]) {
        newDoors[currentIndex] = {
          ...newDoors[currentIndex],
          isOpen: true,
          isWin,
        };
      }

      const nextIndex = currentIndex + 1;
      const isGameComplete = !isWin || nextIndex >= state.doors.length;

      // Calculate new multiplier and win amount
      let newMultiplier = state.currentMultiplier;
      let newWinAmount = state.currentWinAmount;

      if (isWin && newDoors[currentIndex]) {
        // Accumulate multiplier by multiplying the current win amount by the door's multiplier
        const doorMultiplier = newDoors[currentIndex].multiplier;
        newMultiplier = doorMultiplier; // Store current door's multiplier
        newWinAmount = state.currentWinAmount * doorMultiplier; // Multiply accumulated winnings
      }

      return {
        doors: newDoors,
        currentDoorIndex: isGameComplete ? currentIndex : nextIndex,
        gameState: isGameComplete ? 'completed' : 'playing',
        isGameInProgress: !isGameComplete,
        currentMultiplier: isGameComplete ? 0 : newMultiplier,
        currentWinAmount: isGameComplete ? 0 : newWinAmount,
      };
    }),

  resetGame: () =>
    set((state) => ({
      doors: state.doors.map((door) => ({
        ...door,
        isOpen: false,
        isWin: null,
      })),
      currentDoorIndex: 0,
      gameState: 'idle',
      isGameInProgress: false,
      currentMultiplier: 0,
      currentWinAmount: 0,
      isAnimating: false,
    })),

  startGameRound: () =>
    set((state) => ({
      isGameInProgress: true,
      gameState: 'playing' as GameState,
      currentMultiplier: state.doors[0]?.multiplier || 1,
      currentWinAmount: state.betAmount * (state.doors[0]?.multiplier || 1),
    })),

  cashOut: () =>
    set({
      isGameInProgress: false,
      gameState: 'completed' as GameState,
      currentMultiplier: 0,
      currentWinAmount: 0,
    }),

  setAnimating: (isAnimating) => set({ isAnimating }),

  showWinner: (amount) =>
    set({
      showWinnerPopup: true,
      winnerAmount: amount,
    }),

  hideWinner: () =>
    set({
      showWinnerPopup: false,
      winnerAmount: 0,
    }),
}));

/* ================================
   Selector Memoizer
================================ */

function memoizeSelector<T>(
  selector: (state: LadyboyState) => T,
): (state: LadyboyState) => T {
  let lastRounds: LadyboyState['rounds'] | null = null;
  let lastResult: T;

  return (state: LadyboyState) => {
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

export const selectActiveLadyboyRounds = memoizeSelector(
  (state: LadyboyState) => {
    const result: LadyboyRound[] = [];
    const rounds = state.rounds;

    for (const key in rounds) {
      const round = rounds[key];
      if (round.status === 'spinning' || round.status === 'bonus') {
        result.push(round);
      }
    }

    return result;
  },
);

export const selectCompletedLadyboyRounds = memoizeSelector(
  (state: LadyboyState) => {
    const result: LadyboyRound[] = [];
    const rounds = state.rounds;

    for (const key in rounds) {
      const round = rounds[key];
      if (round.status === 'completed') {
        result.push(round);
      }
    }

    return result;
  },
);

export const selectActiveBonusRound = memoizeSelector((state: LadyboyState) => {
  const rounds = state.rounds;

  for (const key in rounds) {
    const round = rounds[key];
    if (round.status === 'bonus') {
      return round;
    }
  }

  return undefined;
});

export const selectCompletedBonusRound = memoizeSelector(
  (state: LadyboyState) => {
    const rounds = state.rounds;

    for (const key in rounds) {
      const round = rounds[key];
      if (
        round.status === 'completed' &&
        round.bonusType &&
        round.bonusType !== 'none'
      ) {
        return round;
      }
    }

    return undefined;
  },
);

export const selectCanPlaceBet = (state: LadyboyState): boolean => {
  const hasActiveBonus = Object.values(state.rounds).some(
    (r) => r.status === 'bonus',
  );
  // Block betting during animation
  return !hasActiveBonus && !state.isAnimating;
};
