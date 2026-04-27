import {
  getMultipliersForRisk,
  selectCanPlaceBet,
  useLadyboyStore,
} from './useLadyboyStore';

const initialState = useLadyboyStore.getState();

const resetStore = () => useLadyboyStore.setState(initialState, true);

const getState = () => useLadyboyStore.getState();

beforeEach(() => {
  resetStore();
});

describe('useLadyboyStore — actions', () => {
  describe('setBetAmount', () => {
    it('updates betAmount', () => {
      getState().setBetAmount(25);
      expect(getState().betAmount).toBe(25);
    });
  });

  describe('setMultiplierTables', () => {
    it('stores multiplier tables per risk level', () => {
      const tables = {
        low: [1.1, 1.5, 2.0],
        medium: [1.5, 2.5, 4.0],
        high: [2.0, 5.0, 10.0],
      };
      getState().setMultiplierTables(tables);
      expect(getState().multiplierTables).toEqual(tables);
    });
  });

  describe('setRisk', () => {
    it('updates the current risk level', () => {
      getState().setRisk('high');
      expect(getState().currentRisk).toBe('high');
    });
  });

  describe('setActiveRoundId', () => {
    it('stores and clears the round id', () => {
      getState().setActiveRoundId('round-1');
      expect(getState().activeRoundId).toBe('round-1');

      getState().setActiveRoundId(null);
      expect(getState().activeRoundId).toBeNull();
    });
  });

  describe('initializeDoors', () => {
    it('builds doors from a multiplier list', () => {
      getState().initializeDoors([1.5, 2.5, 5.0]);

      const { doors, currentDoorIndex, gameState } = getState();
      expect(doors).toHaveLength(3);
      expect(doors[0]).toMatchObject({
        index: 0,
        multiplier: 1.5,
        isOpen: false,
        isWin: null,
        isLastDoor: false,
      });
      expect(doors[2].isLastDoor).toBe(true);
      expect(currentDoorIndex).toBe(0);
      expect(gameState).toBe('idle');
    });
  });

  describe('startGameRound', () => {
    it('marks the game as in progress and seeds the win amount', () => {
      getState().setBetAmount(10);
      getState().startGameRound();

      expect(getState()).toMatchObject({
        isGameInProgress: true,
        gameState: 'playing',
        currentMultiplier: 1,
        currentWinAmount: 10,
      });
    });
  });

  describe('openNextDoor', () => {
    const setupRound = (multipliers: number[], betAmount: number) => {
      getState().setBetAmount(betAmount);
      getState().initializeDoors(multipliers);
      getState().startGameRound();
    };

    it('uses flat multiplication (betAmount * stepMultiplier), not compounding', () => {
      // Backend settles winAmount = betAmount * stepMultiplier (flat).
      // Compounding here would silently diverge from server-side payout.
      setupRound([1.5, 2.5, 5.0], 10);

      getState().openNextDoor(true);
      expect(getState().currentWinAmount).toBe(15); // 10 * 1.5

      getState().openNextDoor(true);
      expect(getState().currentWinAmount).toBe(25); // 10 * 2.5 (NOT 10 * 1.5 * 2.5 = 37.5)
    });

    it('marks the door as open + win, advances the index, keeps the game in progress', () => {
      setupRound([1.5, 2.5], 10);
      getState().openNextDoor(true);

      const state = getState();
      expect(state.doors[0]).toMatchObject({ isOpen: true, isWin: true });
      expect(state.currentDoorIndex).toBe(1);
      expect(state.isGameInProgress).toBe(true);
      expect(state.gameState).toBe('playing');
    });

    it('on a loss: marks the door open + isWin=false, ends the round, zeroes accumulated win', () => {
      setupRound([1.5, 2.5], 10);
      getState().openNextDoor(true); // first door wins
      getState().openNextDoor(false); // second door crashes

      const state = getState();
      expect(state.doors[1]).toMatchObject({ isOpen: true, isWin: false });
      expect(state.isGameInProgress).toBe(false);
      expect(state.gameState).toBe('completed');
      expect(state.currentMultiplier).toBe(0);
      expect(state.currentWinAmount).toBe(0);
    });

    it('on the final door win: completes the game and zeroes accumulated win', () => {
      setupRound([1.5, 2.5], 10);
      getState().openNextDoor(true);
      getState().openNextDoor(true);

      const state = getState();
      expect(state.doors[1]).toMatchObject({ isOpen: true, isWin: true });
      expect(state.isGameInProgress).toBe(false);
      expect(state.gameState).toBe('completed');
      expect(state.currentMultiplier).toBe(0);
      expect(state.currentWinAmount).toBe(0);
    });

    it.each([
      ['low', [0.5, 1.5, 3.0], 5],
      ['medium', [1.0, 2.0, 5.0], 5],
      ['high', [2.0, 5.0, 10.0], 5],
    ])(
      'computes the correct flat win for %s risk',
      (_label, multipliers, betAmount) => {
        setupRound(multipliers, betAmount);
        getState().openNextDoor(true);
        expect(getState().currentWinAmount).toBe(betAmount * multipliers[0]);
      },
    );
  });

  describe('cashOut', () => {
    it('closes the round and zeroes win-tracking fields', () => {
      getState().setBetAmount(10);
      getState().startGameRound();
      getState().cashOut();

      expect(getState()).toMatchObject({
        isGameInProgress: false,
        gameState: 'completed',
        currentMultiplier: 0,
        currentWinAmount: 0,
      });
    });
  });

  describe('resetGame', () => {
    it('returns the round-related state to its initial shape', () => {
      getState().setActiveRoundId('round-1');
      getState().initializeDoors([1.5, 2.5]);
      getState().startGameRound();
      getState().setAnimating(true);

      getState().resetGame();

      const state = getState();
      expect(state.activeRoundId).toBeNull();
      expect(state.currentDoorIndex).toBe(0);
      expect(state.isGameInProgress).toBe(false);
      expect(state.gameState).toBe('idle');
      expect(state.currentMultiplier).toBe(0);
      expect(state.currentWinAmount).toBe(0);
      expect(state.isAnimating).toBe(false);
      // Doors are kept (so the layout stays) but reset to closed.
      expect(state.doors[0]).toMatchObject({ isOpen: false, isWin: null });
    });
  });

  describe('settlement', () => {
    it('requestSettlement / clearSettlement round-trip', () => {
      expect(getState().pendingSettlement).toBeNull();

      getState().requestSettlement('round-1', 'win');
      expect(getState().pendingSettlement).toEqual({
        roundId: 'round-1',
        type: 'win',
      });

      getState().clearSettlement();
      expect(getState().pendingSettlement).toBeNull();
    });
  });

  describe('autoplay', () => {
    it('startAutoplay caps at maxAutoPlays and seeds bet/risk/cashOutDoor', () => {
      getState().startAutoplay(500, 25, 'high', 7);

      expect(getState()).toMatchObject({
        isAuto: true,
        autoRemaining: 100, // capped at maxAutoPlays
        betAmount: 25,
        currentRisk: 'high',
        autoCashOutDoor: 7,
      });
    });

    it('decrementAutoplay reduces autoRemaining but never below 0', () => {
      getState().startAutoplay(2, 10, 'low');
      getState().decrementAutoplay();
      expect(getState().autoRemaining).toBe(1);
      getState().decrementAutoplay();
      getState().decrementAutoplay();
      expect(getState().autoRemaining).toBe(0);
    });

    it('stopAutoplay clears auto-related state', () => {
      getState().startAutoplay(5, 10, 'medium', 3);
      getState().stopAutoplay();

      expect(getState()).toMatchObject({
        isAuto: false,
        autoRemaining: 0,
        autoCashOutDoor: null,
      });
    });
  });

  describe('winner popup', () => {
    it('showWinner / hideWinner round-trip', () => {
      getState().showWinner(42);
      expect(getState()).toMatchObject({
        showWinnerPopup: true,
        winnerAmount: 42,
      });

      getState().hideWinner();
      expect(getState()).toMatchObject({
        showWinnerPopup: false,
        winnerAmount: 0,
      });
    });
  });
});

describe('useLadyboyStore — selectors and helpers', () => {
  describe('selectCanPlaceBet', () => {
    it('returns true when not animating', () => {
      expect(selectCanPlaceBet(getState())).toBe(true);
    });

    it('returns false while animating', () => {
      getState().setAnimating(true);
      expect(selectCanPlaceBet(getState())).toBe(false);
    });
  });

  describe('getMultipliersForRisk', () => {
    it('returns the table for the requested risk', () => {
      getState().setMultiplierTables({
        low: [1.1, 1.5],
        medium: [1.5, 2.5],
        high: [2.0, 5.0],
      });

      expect(getMultipliersForRisk('low')).toEqual([1.1, 1.5]);
      expect(getMultipliersForRisk('high')).toEqual([2.0, 5.0]);
    });

    it('returns an empty array when the table is missing', () => {
      expect(getMultipliersForRisk('low')).toEqual([]);
    });
  });
});
