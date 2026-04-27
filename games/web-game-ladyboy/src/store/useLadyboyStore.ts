import { RiskLevel } from '@/lib/constants';
import { create } from 'zustand';

/* ================================
   Types
================================ */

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

  isAuto: boolean;
  autoRemaining: number;
  maxAutoPlays: number;
  autoCashOutDoor: number | null;

  // Multiplier tables from backend auth response (keyed by risk level)
  multiplierTables: Partial<Record<RiskLevel, number[]>>;

  // Door game state
  activeRoundId: string | null; // Backend round ID for the current game
  doors: DoorState[];
  currentDoorIndex: number;
  gameState: GameState;
  isGameInProgress: boolean;
  currentMultiplier: number;
  currentWinAmount: number;
  isAnimating: boolean;
  showWinnerPopup: boolean;
  winnerAmount: number;

  setRisk: (risk: RiskLevel) => void;
  setBetAmount: (amount: number) => void;
  setMultiplierTables: (tables: Partial<Record<RiskLevel, number[]>>) => void;
  setActiveRoundId: (roundId: string | null) => void;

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
  startGameRound: () => void;
  cashOut: () => void;
  setAnimating: (isAnimating: boolean) => void;
  showWinner: (amount: number) => void;
  hideWinner: () => void;

  // Settlement (delegated to LadyboyRoundManager)
  pendingSettlement: {
    roundId: string;
    type: 'win' | 'crash' | 'cashout';
  } | null;
  requestSettlement: (
    roundId: string,
    type: 'win' | 'crash' | 'cashout',
  ) => void;
  clearSettlement: () => void;
}

/* ================================
   Store
================================ */

export const useLadyboyStore = create<LadyboyState>((set) => ({
  currentRisk: 'low',
  betAmount: 1,

  isAuto: false,
  autoRemaining: 0,
  maxAutoPlays: 100,
  autoCashOutDoor: null,

  multiplierTables: {},

  activeRoundId: null,
  doors: [],
  currentDoorIndex: 0,
  gameState: 'idle',
  isGameInProgress: false,
  currentMultiplier: 0,
  currentWinAmount: 0,
  isAnimating: false,
  showWinnerPopup: false,
  winnerAmount: 0,
  pendingSettlement: null,

  /* ================================
     Core
  ================================ */

  setRisk: (risk) => set({ currentRisk: risk }),

  setBetAmount: (amount) => set({ betAmount: amount }),

  setMultiplierTables: (tables) => set({ multiplierTables: tables }),

  setActiveRoundId: (roundId) => set({ activeRoundId: roundId }),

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

      let newMultiplier = state.currentMultiplier;
      let newWinAmount = state.currentWinAmount;

      if (isWin && newDoors[currentIndex]) {
        // Flat multiplication: backend settles winAmount = betAmount * stepMultiplier,
        // not compounded across doors. Keep the client model identical.
        const doorMultiplier = newDoors[currentIndex].multiplier;
        newMultiplier = doorMultiplier;
        newWinAmount = state.betAmount * doorMultiplier;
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
      activeRoundId: null,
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
      currentMultiplier: 1,
      currentWinAmount: state.betAmount,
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

  requestSettlement: (roundId, type) =>
    set({ pendingSettlement: { roundId, type } }),

  clearSettlement: () => set({ pendingSettlement: null }),
}));

/* ================================
   Selectors
================================ */

export const selectCanPlaceBet = (state: LadyboyState): boolean =>
  !state.isAnimating;

/**
 * Get multipliers for a risk level from the backend-provided tables.
 *
 * Note: this performs a non-reactive snapshot read via getState(). Components
 * that need to re-render when multiplierTables changes should subscribe via
 * `useLadyboyStore((s) => s.multiplierTables[risk] ?? [])` instead.
 */
export function getMultipliersForRisk(risk: RiskLevel): number[] {
  const { multiplierTables } = useLadyboyStore.getState();
  return multiplierTables[risk] ?? [];
}
